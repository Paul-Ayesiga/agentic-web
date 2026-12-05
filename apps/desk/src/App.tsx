import { ArrowUpRightIcon, BotIcon, CircleHelpIcon, ClipboardListIcon, FileSearchIcon, FileTextIcon, PanelRightCloseIcon, PanelRightOpenIcon, RotateCcwIcon, SendIcon, TriangleAlertIcon, WaypointsIcon, XIcon } from "lucide-react"
import { useCallback, useEffect, useState, type ReactNode } from "react"

import { ActivityLog, useActivity, type ActivityNames, type Step, type Turn } from "@tradebridge/ui/agent/activity"
import { ActivityView } from "@tradebridge/ui/agent/activity-view"
import type { Booted } from "@tradebridge/ui/agent/agent-runtime"
import type { Suggestion } from "@tradebridge/ui/agent/assistant-panel"
import { AssistantPage } from "@tradebridge/ui/agent/assistant-page"
import { recordHref, type AgentRecord } from "@tradebridge/ui/agent/record"
import { askAssistant } from "@tradebridge/ui/agent/runtime-chat"
import { Button } from "@tradebridge/ui/components/button"
import { StatusBadge } from "@tradebridge/ui/kit/status-badge"
import { cn } from "@tradebridge/ui/lib/utils"

import { BriefForm } from "@/brief/BriefForm"
import { DossierPanel } from "@/dossier/Dossier"
import { useBrief } from "@/brief/useBrief"
import { core, siteBase } from "@/lib/core"
import { PartnerPanel } from "@/partners/PartnerPanel"
import { partnerResults } from "@/partners/results"

const hostOf = (site: string) => new URL(site).host
const SITE_NAMES = { [location.host]: "TradeBridge Desk (this site)", ...Object.fromEntries(core.PARTNERS.map((p) => [hostOf(p.site), p.name])) }
const text = (v: unknown) => (typeof v === "string" ? v : "")
const WIDE = "(min-width: 80rem)"

const NAMES: ActivityNames = {
  sites: SITE_NAMES,
  agents: {
    tradebridge_coordinator: "Desk coordinator",
    trade_brief_agent: "Trade brief agent",
    tradebridge_logistics_assistant: "TradeBridge Logistics assistant",
    buyer_matcher: "Buyer Exchange's buyer matcher",
    rfq_preparer: "Buyer Exchange's RFQ preparer",
    readiness_assessor: "TradeReady's readiness assessor",
    source_research_agent: "TradeReady's source researcher",
    dossier_composer: "Dossier composer",
  },
  actions: {
    website_get_desk_profile: () => "Read what the Desk offers and today's date",
    website_get_trade_brief: () => "Read the trade brief",
    website_get_trade_dossier: () => "Read the Trade Dossier",
    website_validate_trade_brief: (a) => `Checked a brief: ${text(a.quantityKg) || String(a.quantityKg ?? "?")} kg to ${text(a.destination) || "?"}`,
    website_get_logistics_profile: () => "Read what TradeBridge Logistics offers and today's date",
    website_get_route_catalog: () => "Read the route catalogue",
    website_estimate_route_quote: (a) => `Worked out delivery prices to ${text(a.destination) || "?"}`,
    website_get_buyer_exchange_profile: () => "Read what TradeBridge Buyer Exchange offers and today's date",
    website_search_buyers: (a) => `Matched sample buyers in ${text(a.destination) || "?"}`,
    website_draft_rfq: (a) => `Drafted an RFQ to ${text(a.buyerId) || "?"} (not sent)`,
    website_get_tradeready_profile: () => "Read what TradeBridge TradeReady covers and today's date",
    website_assess_readiness: (a) => `Built the document checklist for ${text(a.destination) || "?"}`,
    website_find_sources: (a) => (a.itemId ? `Looked up the official sources for ${text(a.itemId)}` : "Read the official source catalogue"),
  },
  partners: Object.fromEntries(core.PARTNERS.map((p) => [p.tool, p.name])),
}

const DOSSIER_QUESTION = "Put my Trade Dossier together: what is still unknown or risky?"
const SUGGESTIONS: Suggestion[] = [
  { text: core.ASK_ALL, icon: SendIcon },
  { text: "Make it 800 kg to Mombasa next Friday, kept dry.", icon: ClipboardListIcon },
  { text: DOSSIER_QUESTION, icon: FileTextIcon },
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
    return <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>See the checklist on TradeBridge TradeReady <ArrowUpRightIcon aria-hidden className="size-4" /></a>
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

type Tab = "brief" | "partners" | "dossier" | "activity"
const TABS: { id: Tab; label: string }[] = [
  { id: "brief", label: "Brief" },
  { id: "partners", label: "Partners" },
  { id: "dossier", label: "Dossier" },
  { id: "activity", label: "Activity" },
]

/** Open by default where it fits beside the conversation; kept for this tab, as the AI settings reload the page. */
function useWorkspaceOpen() {
  const [open, setOpen] = useState(() => {
    const kept = sessionStorage.getItem("tradebridge-workspace")
    return kept ? kept === "open" : matchMedia(WIDE).matches
  })
  useEffect(() => {
    try { sessionStorage.setItem("tradebridge-workspace", open ? "open" : "closed") } catch { /* not kept; nothing breaks */ }
  }, [open])
  return [open, setOpen] as const
}

/** The brief, the partners' results and the activity, in tabs: beside the conversation on wide screens, over it elsewhere. */
function Workspace({ open, onClose, tab, onTab, children }: { open: boolean; onClose: () => void; tab: Tab; onTab: (tab: Tab) => void; children: Record<Tab, ReactNode> }) {
  return (
    <aside
      id="workspace"
      aria-label="Workspace"
      className={cn(
        "min-h-0 flex-col bg-surface-2",
        "fixed inset-0 z-40 xl:static xl:z-auto xl:w-[32rem] xl:shrink-0 xl:border-l",
        open ? "flex" : "hidden",
      )}
    >
      <div className="flex h-14 shrink-0 items-center gap-2 border-b bg-background px-3">
        <div role="tablist" aria-label="Workspace" className="flex min-w-0 flex-1 gap-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              onClick={() => onTab(t.id)}
              className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none aria-selected:bg-secondary aria-selected:text-secondary-foreground"
            >
              {t.label}
            </button>
          ))}
        </div>
        <Button variant="ghost" size="icon" aria-label="Close the workspace" title="Close" onClick={onClose}><XIcon /></Button>
      </div>
      {TABS.map((t) => (
        <div key={t.id} id={`panel-${t.id}`} role="tabpanel" aria-labelledby={`tab-${t.id}`} hidden={tab !== t.id} className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          {children[t.id]}
        </div>
      ))}
    </aside>
  )
}

export function App() {
  const brief = useBrief()

  const [log, setLog] = useState<ActivityLog | null>(activityLog)
  const onBoot = useCallback((b: Booted) => {
    booted = b
    setLog((activityLog ??= new ActivityLog(b.trace, NAMES)))
  }, [])
  const turns = useActivity(log)

  const [workspaceOpen, setWorkspaceOpen] = useWorkspaceOpen()
  const [tab, setTab] = useState<Tab>("brief")
  const results = partnerResults(brief.draft, turns)
  // A new partner result shows the Partners tab; the assistant filling in the brief shows the Brief tab.
  const resultKey = Object.values(results).join(" ")
  const [seen, setSeen] = useState({ resultKey, draft: brief.draft })
  if (seen.resultKey !== resultKey || seen.draft !== brief.draft) {
    setSeen({ resultKey, draft: brief.draft })
    if (resultKey && resultKey !== seen.resultKey) setTab("partners")
    else if (brief.draft !== seen.draft && brief.source === "assistant") setTab("brief")
  }

  const ask = (question: string) => {
    // Where the workspace covers the conversation, close it so the visitor sees the request and its consent card.
    if (!matchMedia(WIDE).matches) setWorkspaceOpen(false)
    askAssistant(question)
  }
  const fresh = Object.keys(results).length > 0 && !workspaceOpen

  return (
    <AssistantPage
      siteBase={siteBase}
      onBoot={onBoot}
      icon={WaypointsIcon}
      title="TradeBridge Desk"
      heading="What are you shipping?"
      intro={<>Working for <span className="font-medium text-foreground">{core.BUSINESS.name}</span>, a fictional coffee co-op in Kampala. Describe a shipment, or ask partner sites for delivery prices, buyers and a document checklist for the brief, then export it all as a Trade Dossier. Each partner gets one short line, and only after you agree.</>}
      suggestions={SUGGESTIONS}
      notice="Messages go to the AI provider you choose in Settings. Partner sites get only the one-line request you approve."
      banner={
        <p role="note" className="flex shrink-0 items-center justify-center gap-2 bg-warning-soft px-4 py-1.5 text-center text-xs font-semibold text-warning-foreground">
          <TriangleAlertIcon aria-hidden className="size-3.5 shrink-0" />
          {core.DEMO_NOTICE}
        </p>
      }
      headerExtra={
        <Button variant={workspaceOpen ? "secondary" : "ghost"} className="relative" aria-expanded={workspaceOpen} aria-controls="workspace" onClick={() => setWorkspaceOpen(!workspaceOpen)}>
          {workspaceOpen ? <PanelRightCloseIcon aria-hidden /> : <PanelRightOpenIcon aria-hidden />}
          <span className="hidden sm:inline">Workspace</span>
          {fresh && <span aria-label="New partner results" className="absolute top-1 right-1 size-2 rounded-full bg-primary" />}
        </Button>
      }
      aside={
        <Workspace open={workspaceOpen} onClose={() => setWorkspaceOpen(false)} tab={tab} onTab={setTab}>
          {{
            brief: (
              <section aria-labelledby="brief-heading" className="flex min-w-0 flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 id="brief-heading" className="font-heading text-xl font-bold">Trade brief</h2>
                  <Button variant="ghost" size="sm" onClick={brief.reset}><RotateCcwIcon aria-hidden /> Use the example</Button>
                </div>
                {brief.source === "assistant" && <StatusBadge tone="info" icon={BotIcon}>Filled in by the assistant</StatusBadge>}
                <div className="rounded-xl border bg-card p-4 sm:p-6">
                  <BriefForm draft={brief.draft} issues={brief.checked.ok ? [] : brief.checked.issues} onChange={brief.update} />
                </div>
              </section>
            ),
            partners: <PartnerPanel checked={brief.checked} onAsk={ask} results={results} />,
            dossier: <DossierPanel turns={turns} siteNames={SITE_NAMES} />,
            activity: (
              <section aria-labelledby="activity-heading" aria-live="polite" className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <h2 id="activity-heading" className="font-heading text-xl font-bold">What the assistants did</h2>
                  <p className="text-sm text-muted-foreground">Straight from the runtime's own trace: which agent and which site ran what, what was sent, and what you allowed.</p>
                </div>
                <ActivityView
                  turns={turns}
                  siteNames={SITE_NAMES}
                  onDownload={download}
                  extra={(step, turn) => partnerPage(step) ?? carryRecord(step, turn)}
                  onClear={() => log?.clear()}
                  empty={<p className="text-sm text-muted-foreground">Nothing yet. Ask the Desk and each step appears here as it happens.</p>}
                />
              </section>
            ),
          }}
        </Workspace>
      }
    />
  )
}
