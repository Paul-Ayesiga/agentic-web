import { ArrowUpRightIcon, BotIcon, CircleHelpIcon, ClipboardListIcon, FileSearchIcon, RotateCcwIcon, ShieldCheckIcon, TriangleAlertIcon, TruckIcon, WaypointsIcon, WorkflowIcon } from "lucide-react"
import { useCallback, useState } from "react"

import { ActivityLog, useActivity, type ActivityNames, type Step, type Turn } from "@tradebridge/ui/agent/activity"
import { ActivityView } from "@tradebridge/ui/agent/activity-view"
import type { Booted } from "@tradebridge/ui/agent/agent-runtime"
import { AssistantLauncher, AssistantPanel, useAssistantLayout, type Suggestion } from "@tradebridge/ui/agent/assistant-panel"
import { recordHref, type AgentRecord } from "@tradebridge/ui/agent/record"
import { askAssistant } from "@tradebridge/ui/agent/runtime-chat"
import { ThemeToggle } from "@tradebridge/ui/agent/theme-switch"
import { Button } from "@tradebridge/ui/components/button"
import { Card, CardContent } from "@tradebridge/ui/components/card"
import { StatusBadge } from "@tradebridge/ui/kit/status-badge"
import { cn } from "@tradebridge/ui/lib/utils"

import { BriefForm } from "@/brief/BriefForm"
import { useBrief, type Draft } from "@/brief/useBrief"
import { core, siteBase } from "@/lib/core"
import { PartnerPanel } from "@/partners/PartnerPanel"

const LOGISTICS_HOST = new URL(core.LOGISTICS.site).host
const SITE_NAMES = { [location.host]: "TradeBridge Desk (this site)", [LOGISTICS_HOST]: core.LOGISTICS.name }
const text = (v: unknown) => (typeof v === "string" ? v : "")

const NAMES: ActivityNames = {
  sites: SITE_NAMES,
  agents: { tradebridge_coordinator: "Desk coordinator", trade_brief_agent: "Trade brief agent", tradebridge_logistics_assistant: "TradeBridge Logistics assistant" },
  actions: {
    website_get_desk_profile: () => "Read what the Desk offers and today's date",
    website_get_trade_brief: () => "Read the trade brief",
    website_validate_trade_brief: (a) => `Checked a brief: ${text(a.quantityKg) || String(a.quantityKg ?? "?")} kg to ${text(a.destination) || "?"}`,
    website_get_logistics_profile: () => "Read what TradeBridge Logistics offers and today's date",
    website_get_route_catalog: () => "Read the route catalogue",
    website_estimate_route_quote: (a) => `Worked out delivery prices to ${text(a.destination) || "?"}`,
  },
  partners: Object.fromEntries(core.PARTNERS.map((p) => [p.tool, p.name])),
}

const SUGGESTIONS: Suggestion[] = [
  { text: "Get delivery prices for my trade brief.", icon: TruckIcon },
  { text: "Make it 800 kg to Mombasa next Friday, kept dry.", icon: ClipboardListIcon },
  { text: "What can you not do for me?", icon: CircleHelpIcon },
]

const STEPS = [
  { icon: ClipboardListIcon, title: "Write the brief", text: "Fill it in below, or tell the assistant in your own words. It checks every field." },
  { icon: ShieldCheckIcon, title: "You agree first", text: "Each partner site gets one short line, without your name or value, and only after you say yes." },
  { icon: WorkflowIcon, title: "Partner sites' agents answer", text: "Their own agents work in your browser. Every step shows below." },
]

/** The arguments of the partner's latest successful estimate for this brief, if its agent made one. */
function estimateFor(draft: Draft, turns: Turn[]) {
  const city = core.DESTINATIONS.find((d) => d.id === draft.destination)?.city.toLowerCase()
  for (const turn of [...turns].reverse()) {
    for (const step of [...turn.steps].reverse()) {
      const a = step.args
      if (step.tool !== "website_estimate_route_quote" || step.status !== "done" || !a || !city) continue
      if (Number(a.weightKg) === Number(draft.quantityKg) && text(a.shipDate) === draft.shipDate && text(a.commodity) === draft.commodity
        && text(a.destination).toLowerCase().startsWith(city)) return a
    }
  }
  return undefined
}

// One log per page, made when the runtime boots (StrictMode runs effects twice in development).
let booted: Booted | null = null
let activityLog: ActivityLog | null = null

/** The partner's full estimate page, filled in from the arguments its agent actually ran with. */
function partnerEstimate(step: Step) {
  if (step.tool !== "website_estimate_route_quote" || step.status !== "done" || !step.args) return null
  const a = step.args
  const handling = Array.isArray(a.handling) ? a.handling.map(String) : []
  const href = core.estimateLink({ city: text(a.destination), commodity: text(a.commodity), weightKg: Number(a.weightKg), shipDate: text(a.shipDate), handling })
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 self-start text-sm font-medium text-primary underline-offset-4 hover:underline">
      See the full estimate on TradeBridge Logistics <ArrowUpRightIcon aria-hidden className="size-4" />
    </a>
  )
}

/**
 * A link that carries this exchange to TradeBridge Logistics in its # fragment: only what crossed between the sites
 * (the request sent, the steps its assistant ran and its answer), never the visitor's question.
 */
function carryRecord(step: Step, turn: Turn) {
  if (step.kind !== "partner" || step.status !== "done" || !step.answer) return null
  const after = turn.steps.slice(turn.steps.indexOf(step) + 1)
  const end = after.findIndex((s) => s.kind === "partner")
  const record: AgentRecord = {
    v: 1,
    id: `${turn.id}-${step.id}`,
    at: turn.at ?? new Date().toISOString(),
    from: "TradeBridge Desk",
    fromHost: location.host,
    to: core.LOGISTICS.name,
    request: step.detail ?? "",
    answer: step.answer,
    steps: (end < 0 ? after : after.slice(0, end))
      .filter((s) => s.site === LOGISTICS_HOST && s.tool)
      .map((s) => ({ tool: s.tool!, args: s.args, status: s.status })),
  }
  return (
    <a href={recordHref(core.LOGISTICS.site, record)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 self-start text-sm font-medium text-primary underline-offset-4 hover:underline">
      <FileSearchIcon aria-hidden className="size-4" /> Show this exchange on TradeBridge Logistics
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

export function App() {
  const brief = useBrief()

  const [log, setLog] = useState<ActivityLog | null>(activityLog)
  const onBoot = useCallback((b: Booted) => {
    booted = b
    setLog((activityLog ??= new ActivityLog(b.trace, NAMES)))
  }, [])
  const turns = useActivity(log)

  const assistant = useAssistantLayout()
  const { open: assistantOpen, setOpen } = assistant
  const closeAssistant = useCallback(() => {
    setOpen(false)
    requestAnimationFrame(() => document.getElementById("assistant-launcher")?.focus())
  }, [setOpen])

  const askForPrices = () => {
    setOpen(true)
    // The panel's chat mounts with it; ask once it is there.
    requestAnimationFrame(() => askAssistant("Get delivery prices for my trade brief."))
  }
  const estimate = estimateFor(brief.draft, turns)

  return (
    <div className={cn("min-h-svh bg-surface-2 transition-[padding]", assistantOpen && (assistant.wide ? "lg:pr-192" : "lg:pr-112"))}>
      <p role="note" className="flex items-center justify-center gap-2 bg-warning-soft px-4 py-2 text-center text-sm font-semibold text-warning-foreground">
        <TriangleAlertIcon aria-hidden className="size-4 shrink-0" />
        {core.DEMO_NOTICE}
      </p>

      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground" aria-hidden>
              <WaypointsIcon className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="font-heading text-lg font-bold">TradeBridge Desk</p>
              <p className="truncate text-xs text-muted-foreground">Working for {core.BUSINESS.name}, a fictional coffee co-op in {core.BUSINESS.location}</p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-10 px-4 pt-8 pb-28 sm:px-6 sm:pt-12">
        <div className="flex flex-col gap-3">
          <h1 className="font-heading text-3xl font-bold sm:text-4xl">Plan a coffee shipment from Kampala</h1>
          <p className="max-w-3xl text-base text-muted-foreground">
            One trade brief, then answers from independent partner sites. The Desk's assistant checks the brief and asks each partner's own assistant, with your consent. Everything here is sample data: nothing is booked, paid or sent to a buyer.
          </p>
        </div>

        <ol aria-label="How it works" className="grid gap-3 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-3 rounded-xl border bg-card p-4">
              <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">{i + 1}</span>
              <div className="flex min-w-0 flex-col gap-1">
                <p className="flex items-center gap-2 text-sm font-semibold"><s.icon aria-hidden className="size-4" /> {s.title}</p>
                <p className="text-sm text-muted-foreground">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <section aria-labelledby="brief-heading" className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="brief-heading" className="font-heading text-xl font-bold">Trade brief</h2>
              <div className="flex flex-wrap items-center gap-2">
                {brief.source === "assistant" && <StatusBadge tone="info" icon={BotIcon}>Filled in by the assistant</StatusBadge>}
                <Button variant="ghost" size="sm" onClick={brief.reset}><RotateCcwIcon aria-hidden /> Use the example</Button>
              </div>
            </div>
            <Card>
              <CardContent className="py-2 sm:px-8 sm:py-4">
                <BriefForm draft={brief.draft} issues={brief.checked.ok ? [] : brief.checked.issues} onChange={brief.update} />
              </CardContent>
            </Card>
          </section>
          <div className="min-w-0 lg:sticky lg:top-6">
            <PartnerPanel checked={brief.checked} onAsk={askForPrices} estimate={estimate} />
          </div>
        </div>

        <section aria-labelledby="activity-heading" aria-live="polite" className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="activity-heading" className="font-heading text-xl font-bold">What the assistants did</h2>
            <p className="text-sm text-muted-foreground">Straight from the runtime's own trace: which agent and which site ran what, what was sent, and what you allowed.</p>
          </div>
          <div className="rounded-xl border bg-card p-5 sm:p-6">
            <ActivityView
              turns={turns}
              siteNames={SITE_NAMES}
              onDownload={download}
              extra={(step, turn) => partnerEstimate(step) ?? carryRecord(step, turn)}
              onClear={() => log?.clear()}
              empty={
                <div className="flex flex-col items-start gap-3">
                  <p className="text-sm text-muted-foreground">Nothing yet. Ask for delivery prices and each step appears here as it happens.</p>
                  <Button variant="outline" onClick={askForPrices}><TruckIcon aria-hidden /> Get delivery prices for the brief</Button>
                </div>
              }
            />
          </div>
        </section>

        <footer className="flex flex-col gap-1 border-t pt-6 text-xs text-muted-foreground">
          <p>
            Partner sites: {core.PARTNERS.map((p, i) => (
              <span key={p.id}>{i > 0 && ", "}<a className="underline underline-offset-4" href={p.site} target="_blank" rel="noopener noreferrer">{p.name}</a></span>
            ))}. Each is a separate demo site with its own agent and synthetic data.
          </p>
        </footer>
      </main>

      <AssistantLauncher open={assistantOpen} onOpen={() => setOpen(true)} label="Ask the Desk" />
      <AssistantPanel
        open={assistantOpen}
        onClose={closeAssistant}
        wide={assistant.wide}
        onWideChange={assistant.setWide}
        siteBase={siteBase}
        title="TradeBridge Desk"
        heading="What are you shipping?"
        intro="Tell me about the shipment in your own words, or ask for delivery prices for the brief on the page. I ask partner sites only after you agree."
        suggestions={SUGGESTIONS}
        notice="Messages go to the AI provider you choose in Settings. Partner sites get only the one-line request you approve."
        onBoot={onBoot}
      />
    </div>
  )
}
