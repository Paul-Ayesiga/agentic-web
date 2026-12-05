import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, CheckIcon, CircleHelpIcon, ClipboardListIcon, FileSearchIcon, FileTextIcon, InfoIcon, RotateCcwIcon, SendIcon, WaypointsIcon } from "lucide-react"
import { useCallback, useEffect, useState } from "react"

import { ActivityLog, useActivity, type ActivityNames, type Step, type Turn } from "@tradebridge/ui/agent/activity"
import { ActivityView } from "@tradebridge/ui/agent/activity-view"
import type { Booted } from "@tradebridge/ui/agent/agent-runtime"
import { AssistantLauncher, AssistantPanel, useAssistantLayout, type Suggestion } from "@tradebridge/ui/agent/assistant-panel"
import { recordHref, type AgentRecord } from "@tradebridge/ui/agent/record"
import { ThemeToggle } from "@tradebridge/ui/agent/theme-switch"
import { Button } from "@tradebridge/ui/components/button"
import { CurrencyPicker } from "@tradebridge/ui/kit/currency"
import { StatusBadge } from "@tradebridge/ui/kit/status-badge"
import { cn } from "@tradebridge/ui/lib/utils"

import { Answers, type PartnerId } from "@/answers/Answers"
import { BriefForm } from "@/brief/BriefForm"
import { useBrief, type Draft } from "@/brief/useBrief"
import { DossierPanel } from "@/dossier/Dossier"
import { core, siteBase } from "@/lib/core"
import { partnerResults } from "@/partners/results"

const hostOf = (site: string) => new URL(site).host
const SITE_NAMES = { [location.host]: "TradeBridge Desk (this site)", ...Object.fromEntries(core.PARTNERS.map((p) => [hostOf(p.site), p.name])) }
const text = (v: unknown) => (typeof v === "string" ? v : "")

const NAMES: ActivityNames = {
  sites: SITE_NAMES,
  agents: {
    tradebridge_coordinator: "Desk coordinator",
    trade_brief_agent: "Trade brief agent",
    tradebridge_logistics_assistant: "TradeBridge Logistics assistant",
    buyer_matcher: "Buyer Exchange's buyer matcher",
    rfq_preparer: "Buyer Exchange's message writer",
    readiness_assessor: "TradeReady's papers checker",
    source_research_agent: "TradeReady's source researcher",
    dossier_composer: "Summary writer",
  },
  actions: {
    website_get_desk_profile: () => "Read what the Desk offers and today's date",
    website_get_trade_brief: () => "Read your coffee's details",
    website_get_trade_dossier: () => "Read your summary",
    website_validate_trade_brief: (a) => `Checked the details: ${text(a.quantityKg) || String(a.quantityKg ?? "?")} kg to ${text(a.destination) || "?"}`,
    website_get_logistics_profile: () => "Read what TradeBridge Logistics offers and today's date",
    website_get_route_catalog: () => "Read the list of routes",
    website_estimate_route_quote: (a) => `Worked out transport prices to ${text(a.destination) || "?"}`,
    website_get_buyer_exchange_profile: () => "Read what TradeBridge Buyer Exchange offers and today's date",
    website_search_buyers: (a) => `Found sample buyers in ${text(a.destination) || "?"}`,
    website_draft_rfq: (a) => `Drafted a message to ${text(a.buyerId) || "?"} (not sent)`,
    website_get_tradeready_profile: () => "Read what TradeBridge TradeReady covers and today's date",
    website_assess_readiness: (a) => `Listed the papers for ${text(a.destination) || "?"}`,
    website_find_sources: (a) => (a.itemId ? `Looked up the official sources for ${text(a.itemId)}` : "Read the list of official sources"),
  },
  partners: Object.fromEntries(core.PARTNERS.map((p) => [p.tool, p.name])),
}

const SUGGESTIONS: Suggestion[] = [
  { text: core.ASK_ALL, icon: SendIcon },
  { text: "Make it 800 kg to Mombasa next Friday, kept dry.", icon: ClipboardListIcon },
  { text: "Put my Trade Dossier together: what is still unknown or risky?", icon: FileTextIcon },
  { text: "What can you not do for me?", icon: CircleHelpIcon },
]

// One log per page, made when the runtime boots (StrictMode runs effects twice in development).
let booted: Booted | null = null
let activityLog: ActivityLog | null = null

const partnerOf = (step: Step) => core.PARTNERS.find((p) => step.title === `Asked ${p.name}`)
const linkClass = "mt-1 inline-flex items-center gap-1 self-start text-sm font-medium text-primary underline-offset-4 hover:underline"

/** A link to the partner's own page for a partner step's result, filled in from the arguments its agent ran with. */
function partnerPage(step: Step) {
  const a = step.args
  if (step.status !== "done" || !a) return null
  const handling = Array.isArray(a.handling) ? a.handling.map(String) : []
  if (step.tool === "website_estimate_route_quote") {
    const href = core.estimateLink({ city: text(a.destination), commodity: text(a.commodity), weightKg: Number(a.weightKg), shipDate: text(a.shipDate), handling })
    return <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>See the full estimate on TradeBridge Logistics <ArrowUpRightIcon aria-hidden className="size-4" /></a>
  }
  if (step.tool === "website_draft_rfq" || step.tool === "website_search_buyers") {
    const href = core.buyersLink({ city: text(a.destination), commodity: text(a.commodity), quantityKg: Number(a.quantityKg), shipDate: text(a.shipDate) || core.todayIso(), handling, buyerId: text(a.buyerId) })
    return <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>See it on TradeBridge Buyer Exchange <ArrowUpRightIcon aria-hidden className="size-4" /></a>
  }
  if (step.tool === "website_assess_readiness") {
    const href = core.tradereadyLink({ city: text(a.destination), commodity: text(a.commodity), quantityKg: Number(a.quantityKg), shipDate: text(a.shipDate) })
    return <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>See the list on TradeBridge TradeReady <ArrowUpRightIcon aria-hidden className="size-4" /></a>
  }
  return null
}

/**
 * A link that carries this exchange to the partner in its # fragment: only what crossed between the sites (the
 * request sent, the steps its assistant ran and its answer), never the visitor's question.
 */
function carryRecord(step: Step, turn: Turn) {
  const partner = partnerOf(step)
  if (step.kind !== "partner" || step.status !== "done" || !step.answer || !partner) return null
  const host = hostOf(partner.site)
  const after = turn.steps.slice(turn.steps.indexOf(step) + 1)
  const end = after.findIndex((s) => s.kind === "partner")
  const record: AgentRecord = {
    v: 1,
    id: `${turn.id}-${step.id}`,
    at: turn.at ?? new Date().toISOString(),
    from: "TradeBridge Desk",
    fromHost: location.host,
    to: partner.name,
    request: step.detail ?? "",
    answer: step.answer,
    steps: (end < 0 ? after : after.slice(0, end)).filter((s) => s.site === host && s.tool).map((s) => ({ tool: s.tool!, args: s.args, status: s.status })),
  }
  return (
    <a href={recordHref(partner.site, record)} target="_blank" rel="noopener noreferrer" className={linkClass}>
      <FileSearchIcon aria-hidden className="size-4" /> Show this exchange on {partner.name}
    </a>
  )
}

function download() {
  const trace = booted?.trace as unknown as { export(): unknown } | undefined
  if (!trace) return
  const url = URL.createObjectURL(new Blob([JSON.stringify(trace.export(), null, 2)], { type: "application/json" }))
  const a = Object.assign(document.createElement("a"), { href: url, download: `tradebridge-trace-${new Date().toISOString().slice(0, 19).replaceAll(":", "-")}.json` })
  a.click()
  URL.revokeObjectURL(url)
}

type View = "coffee" | "answers" | "summary" | "details"
const STEPS: { id: Exclude<View, "details">; label: string }[] = [
  { id: "coffee", label: "Your coffee" },
  { id: "answers", label: "Answers" },
  { id: "summary", label: "Summary" },
]

/** A value kept for this tab, so the AI settings' "Save and start", which reloads the page, comes back to it. */
function useKept<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const kept = sessionStorage.getItem(key)
      return kept ? (JSON.parse(kept) as T) : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try { sessionStorage.setItem(key, JSON.stringify(value)) } catch { /* not kept; nothing breaks */ }
  }, [key, value])
  return [value, setValue] as const
}

/** The three steps, numbered, with a tick for the ones behind. A step needs a complete shipment to open. */
function StepNav({ view, ready, onGo }: { view: View; ready: boolean; onGo: (view: View) => void }) {
  const at = STEPS.findIndex((s) => s.id === view)
  return (
    <nav aria-label="Steps">
      <ol className="flex items-center gap-1 sm:gap-2">
        {STEPS.map((s, n) => {
          const current = s.id === view
          const done = at > n
          return (
            <li key={s.id} className="flex items-center gap-2">
              {n > 0 && <span aria-hidden className="h-px w-3 bg-border sm:w-6 lg:w-10" />}
              <button
                type="button"
                aria-current={current ? "step" : undefined}
                disabled={n > 0 && !ready}
                onClick={() => onGo(s.id)}
                className={cn(
                  "flex min-h-10 items-center gap-2 rounded-full p-1.5 text-sm font-medium sm:pr-4 transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50",
                  current ? "bg-primary pr-4 text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <span aria-hidden className={cn("flex size-7 items-center justify-center rounded-full text-xs font-bold", current ? "bg-primary-foreground text-primary" : done ? "bg-success-soft text-success-foreground" : "bg-muted")}>
                  {done ? <CheckIcon className="size-4" /> : n + 1}
                </span>
                <span className={cn(!current && "sr-only sm:not-sr-only")}>{s.label}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

function PageTitle({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="font-heading text-3xl font-bold text-balance sm:text-4xl">{title}</h1>
      {lead && <p className="max-w-2xl text-base text-pretty text-muted-foreground">{lead}</p>}
    </div>
  )
}

/** Which partner pages to show for this shipment: the ones its assistant ran, or the ones the visitor asked here. */
function usePartnerLinks(draft: Draft, checked: ReturnType<typeof core.validateBrief>, turns: Turn[]) {
  const key = checked.ok ? JSON.stringify(checked.partnerRequests) : ""
  const [kept, setKept] = useKept<{ key: string; asked: boolean; buyerId: string; sellingTo?: string | null }>("tradebridge-asked", { key: "", asked: false, buyerId: "" })
  const mine = kept.key === key ? kept : { key, asked: false, buyerId: "" }
  const agent = partnerResults(draft, turns)
  const links: Partial<Record<PartnerId, string>> = {}
  if (checked.ok) {
    const { brief } = checked
    const drafted = mine.buyerId
      ? core.buyersLink({ city: brief.destination.city, commodity: brief.commodity, quantityKg: brief.quantityKg, shipDate: draft.shipDate, handling: draft.handling, buyerId: mine.buyerId })
      : undefined
    links.logistics = agent[core.LOGISTICS.tool] ?? (mine.asked ? checked.estimateLink : undefined)
    links.buyers = drafted ?? agent[core.BUYERS.tool] ?? (mine.asked ? checked.buyersLink : undefined)
    links.tradeready = agent[core.TRADEREADY.tool] ?? (mine.asked ? checked.tradereadyLink : undefined)
    // Writing to a buyer abroad asks TradeReady for the papers to sell there too (its demo example lines).
    if (links.tradeready && mine.sellingTo) {
      const url = new URL(links.tradeready)
      url.searchParams.set("sellingTo", mine.sellingTo)
      links.tradeready = url.href
    }
  }
  return {
    links,
    ask: () => setKept({ ...mine, key, asked: true }),
    draftTo: (buyerId: string, sellingTo: string | null) => setKept({ ...mine, key, buyerId, sellingTo }),
  }
}

export function App() {
  const brief = useBrief()
  const { checked } = brief

  const [log, setLog] = useState<ActivityLog | null>(activityLog)
  const onBoot = useCallback((b: Booted) => {
    booted = b
    setLog((activityLog ??= new ActivityLog(b.trace, NAMES)))
  }, [])
  const turns = useActivity(log)
  const partners = usePartnerLinks(brief.draft, checked, turns)

  const [kept, setView] = useKept<View>("tradebridge-step", "coffee")
  // A step after the first needs a complete shipment.
  const view: View = !checked.ok && (kept === "answers" || kept === "summary") ? "coffee" : kept
  const go = (next: View) => {
    setView(next)
    window.scrollTo({ top: 0 })
  }

  // What the assistant does shows where it lands: a shipment it filled in, or a partner's new answer.
  const resultKey = Object.values(partnerResults(brief.draft, turns)).join(" ")
  const [seen, setSeen] = useState({ resultKey, draft: brief.draft })
  if (seen.resultKey !== resultKey || seen.draft !== brief.draft) {
    setSeen({ resultKey, draft: brief.draft })
    if (resultKey && resultKey !== seen.resultKey) setView("answers")
    else if (brief.draft !== seen.draft && brief.source === "assistant") setView("coffee")
  }

  const assistant = useAssistantLayout()
  const { setOpen } = assistant
  const closeAssistant = useCallback(() => {
    setOpen(false)
    // The launcher renders again only after this update, so focus it on the next frame.
    requestAnimationFrame(() => document.getElementById("assistant-launcher")?.focus())
  }, [setOpen])

  return (
    // From lg the page makes room for the open assistant (448px, or 768px widened) instead of hiding under it.
    <div className={cn("flex min-h-svh flex-col bg-surface-2 transition-[padding]", assistant.open && (assistant.wide ? "lg:pr-192" : "lg:pr-112"))}>
      <p role="note" className="flex items-center justify-center gap-2 bg-warning-soft px-4 py-2 text-center text-sm text-warning-foreground">
        <InfoIcon aria-hidden className="size-4 shrink-0" />
        <span><span className="font-semibold">Demo:</span> a made-up coffee co-op and sample data. Nothing is booked, paid or sent.</span>
      </p>

      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6">
          <button type="button" onClick={() => go("coffee")} className="flex min-w-[15rem] flex-1 items-center gap-3 rounded-lg text-left focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
            <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"><WaypointsIcon className="size-5" /></span>
            <span className="min-w-0">
              <span className="block font-heading text-lg font-bold">TradeBridge</span>
              <span className="block truncate text-xs text-muted-foreground">Selling coffee from Kampala to Kenya · for {core.BUSINESS.name}</span>
            </span>
          </button>
          <div className="flex w-full items-center justify-between gap-1 sm:w-auto sm:justify-end">
            <CurrencyPicker label="Prices in" />
            <Button variant={view === "details" ? "secondary" : "ghost"} aria-pressed={view === "details"} onClick={() => go(view === "details" ? "coffee" : "details")}>
              <InfoIcon aria-hidden /> <span className="hidden sm:inline">How it works</span>
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-6 pb-28 sm:px-6 sm:py-10">
        {view !== "details" && <StepNav view={view} ready={checked.ok} onGo={go} />}

        {view === "coffee" && (
          <>
            <PageTitle title="Tell us about your coffee" lead="Four quick questions. Then we ask partner sites what it costs to send, who might buy it, and which papers you need." />
            {brief.source === "assistant" && <StatusBadge tone="info">Filled in by the assistant. Change anything you like.</StatusBadge>}
            <div className="rounded-2xl border bg-card p-5 sm:p-8">
              <BriefForm draft={brief.draft} issues={checked.ok ? [] : checked.issues} onChange={brief.update} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button variant="ghost" onClick={brief.reset}><RotateCcwIcon aria-hidden /> Use the example</Button>
              <Button size="lg" disabled={!checked.ok} onClick={() => go("answers")}>Next: ask for prices <ArrowRightIcon aria-hidden /></Button>
            </div>
            {!checked.ok && <p className="text-right text-sm text-muted-foreground">Answer the questions above to go on.</p>}
          </>
        )}

        {view === "answers" && checked.ok && (
          <>
            <PageTitle title="Prices, buyers and papers" />
            <Answers checked={checked} links={partners.links} onAsk={partners.ask} onDraft={partners.draftTo} onEdit={() => go("coffee")} onNext={() => go("summary")} />
          </>
        )}

        {view === "summary" && checked.ok && (
          <>
            <PageTitle title="Your summary" lead="Everything in one place: your coffee, the answers, and what to check. Print it or save it as a PDF." />
            <div className="rounded-2xl border bg-card p-5 sm:p-8">
              <DossierPanel turns={turns} siteNames={SITE_NAMES} />
            </div>
            <Button variant="ghost" className="self-start" onClick={() => go("answers")}><ArrowLeftIcon aria-hidden /> Back to the answers</Button>
          </>
        )}

        {view === "details" && (
          <>
            <Button variant="ghost" className="-ml-2 self-start" onClick={() => go("coffee")}><ArrowLeftIcon aria-hidden /> Back</Button>
            <PageTitle title="How it works" lead="TradeBridge is four websites. This one keeps your coffee's details. Three partner sites each answer one question: transport, buyers and papers. You can use the steps yourself, or ask the assistant to do them for you." />
            <ul className="grid gap-3 sm:grid-cols-3">
              {core.PARTNERS.map((p) => (
                <li key={p.id} className="flex flex-col gap-1 rounded-2xl border bg-card p-4 text-sm">
                  <a href={p.site} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline">{p.name} <ArrowUpRightIcon aria-hidden className="size-4" /></a>
                  <span className="text-muted-foreground">{p.offers}.</span>
                </li>
              ))}
            </ul>
            <section aria-labelledby="activity-heading" aria-live="polite" className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h2 id="activity-heading" className="font-heading text-xl font-bold">What the assistants did</h2>
                <p className="text-sm text-muted-foreground">When you use the assistant, each step shows here: which assistant and which website ran what, what was sent, and what you allowed. It comes straight from the assistant's own log.</p>
              </div>
              <div className="rounded-2xl border bg-card p-5 sm:p-6">
                <ActivityView
                  turns={turns}
                  siteNames={SITE_NAMES}
                  onDownload={download}
                  extra={(step, turn) => partnerPage(step) ?? carryRecord(step, turn)}
                  onClear={() => log?.clear()}
                  empty={<p className="text-sm text-muted-foreground">Nothing yet. Ask the assistant something and each step appears here as it happens.</p>}
                />
              </div>
            </section>
          </>
        )}
      </main>

      <AssistantLauncher open={assistant.open} onOpen={() => setOpen(true)} label="Ask a question" />
      <AssistantPanel
        open={assistant.open}
        onClose={closeAssistant}
        wide={assistant.wide}
        onWideChange={assistant.setWide}
        siteBase={siteBase}
        title="Ask a question"
        heading="Ask in your own words"
        intro="Tell me about your coffee and I fill in the details, ask the partner sites for you once you say yes, and explain their answers."
        suggestions={SUGGESTIONS}
        notice="Messages go to the AI provider you choose in Settings. Partner sites get only the short request you approve."
        onBoot={onBoot}
      />
    </div>
  )
}
