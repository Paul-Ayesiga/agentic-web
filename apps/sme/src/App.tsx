import { ArrowUpRightIcon, FileSearchIcon, CircleHelpIcon, CoffeeIcon, ListIcon, ShieldCheckIcon, TriangleAlertIcon, TruckIcon, WorkflowIcon } from "lucide-react"
import { useCallback, useEffect, useState } from "react"

import { ActivityLog, useActivity, type ActivityNames, type Step, type Turn } from "@tradebridge/ui/agent/activity"
import { ActivityView } from "@tradebridge/ui/agent/activity-view"
import type { Booted } from "@tradebridge/ui/agent/agent-runtime"
import { AssistantLauncher, AssistantPanel, useAssistantLayout, type Suggestion } from "@tradebridge/ui/agent/assistant-panel"
import { recordHref, type AgentRecord } from "@tradebridge/ui/agent/record"
import { askAssistant } from "@tradebridge/ui/agent/runtime-chat"
import { ThemeToggle } from "@tradebridge/ui/agent/theme-switch"
import { Button } from "@tradebridge/ui/components/button"
import { cn } from "@tradebridge/ui/lib/utils"

import { core, RESULT_EVENT, siteBase } from "@/lib/core"
import { OrderDetail, OrderList, type Order } from "@/orders/Orders"

const LOGISTICS_HOST = new URL(core.LOGISTICS.site).host
const SITE_NAMES = { [location.host]: "Nile Bean Co-op (this site)", [LOGISTICS_HOST]: core.LOGISTICS.name }
const text = (v: unknown) => (typeof v === "string" ? v : "")

const NAMES: ActivityNames = {
  sites: SITE_NAMES,
  agents: { tradebridge_sme_assistant: "Nile Bean assistant", tradebridge_logistics_assistant: "TradeBridge Logistics assistant" },
  actions: {
    website_get_business_profile: () => "Read the co-op's profile and today's date",
    website_list_orders: () => "Read the order list",
    website_get_order: (a) => `Read order ${text(a.orderId)}`,
    website_get_logistics_profile: () => "Read what TradeBridge Logistics offers and today's date",
    website_get_route_catalog: () => "Read the route catalogue",
    website_estimate_route_quote: (a) => `Worked out delivery prices to ${text(a.destination) || "?"}`,
  },
  partners: { tradebridge_logistics: core.LOGISTICS.name },
}

const SUGGESTIONS: Suggestion[] = [
  { text: "Which orders need a delivery price?", icon: ListIcon },
  { text: "Get delivery prices for order NB-1042.", icon: TruckIcon },
  { text: "What can you not do for me?", icon: CircleHelpIcon },
]

const STEPS = [
  { icon: CoffeeIcon, title: "Pick an order", text: "Your buyers' orders, with what each needs and when it must leave." },
  { icon: ShieldCheckIcon, title: "You agree first", text: "The assistant shows the one line it would send, and asks before contacting the partner." },
  { icon: WorkflowIcon, title: "Two sites' agents work together", text: "TradeBridge Logistics' own agent prices it in your browser. Every step shows below." },
]

/** The arguments of the partner's latest successful estimate for this order, if its agent made one. */
function estimateFor(order: Order, turns: Turn[]) {
  for (const turn of [...turns].reverse()) {
    for (const step of [...turn.steps].reverse()) {
      const a = step.args
      if (step.tool !== "website_estimate_route_quote" || step.status !== "done" || !a) continue
      if (Number(a.weightKg) === order.weightKg && text(a.shipDate) === order.shipDate.date && text(a.commodity) === order.commodity
        && text(a.destination).toLowerCase().startsWith(order.destination.city.toLowerCase())) return a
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
    from: "Nile Bean Co-op",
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
  const orders = core.listOrders().orders
  const [selected, setSelected] = useState(orders[0].id)
  const order = orders.find((o) => o.id === selected) ?? orders[0]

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

  // When the assistant reads an order, show that order on the page too.
  useEffect(() => {
    const onResult = (e: Event) => {
      const { action, result } = (e as CustomEvent<{ action: string; result: { ok?: boolean; order?: { id: string } } }>).detail
      if (action === "get_order" && result.ok && result.order) setSelected(result.order.id)
    }
    window.addEventListener(RESULT_EVENT, onResult)
    return () => window.removeEventListener(RESULT_EVENT, onResult)
  }, [])

  const askForPrices = () => {
    setOpen(true)
    // The panel's chat mounts with it; ask once it is there.
    requestAnimationFrame(() => askAssistant(`Get delivery prices for order ${order.id}.`))
  }

  return (
    <div className={cn("min-h-svh bg-surface-2 transition-[padding]", assistantOpen && (assistant.wide ? "lg:pr-192" : "lg:pr-112"))}>
      <p role="note" className="flex items-center justify-center gap-2 bg-warning-soft px-4 py-2 text-center text-sm font-semibold text-warning-foreground">
        <TriangleAlertIcon aria-hidden className="size-4 shrink-0" />
        {core.DEMO_NOTICE}
      </p>

      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground" aria-hidden>
              <CoffeeIcon className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="font-heading text-lg font-bold">Nile Bean Co-op</p>
              <p className="text-xs text-muted-foreground">A fictional coffee co-op in Kampala. Not a real business.</p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex max-w-5xl flex-col gap-10 px-4 pt-8 pb-28 sm:px-6 sm:pt-12">
        <div className="flex flex-col gap-3">
          <h1 className="font-heading text-3xl font-bold sm:text-4xl">Your orders, and what it costs to deliver them</h1>
          <p className="max-w-3xl text-base text-muted-foreground">
            Ask the co-op's assistant for delivery prices. It asks TradeBridge Logistics, a separate website, whose own assistant works the prices out. You see every step, and nothing leaves this page without your yes.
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

        <section aria-labelledby="orders-heading" className="flex flex-col gap-4">
          <h2 id="orders-heading" className="font-heading text-xl font-bold">Orders waiting for a delivery price</h2>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <OrderList orders={orders} selected={order.id} onSelect={setSelected} priced={orders.filter((o) => estimateFor(o, turns)).map((o) => o.id)} />
            <OrderDetail order={order} onAsk={askForPrices} estimate={estimateFor(order, turns)} />
          </div>
        </section>

        <section aria-labelledby="activity-heading" aria-live="polite" className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="activity-heading" className="font-heading text-xl font-bold">What the assistants did</h2>
            <p className="text-sm text-muted-foreground">Straight from the assistant's own trace: which site ran what, what was sent, and what you allowed.</p>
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
                  <Button variant="outline" onClick={askForPrices}><TruckIcon aria-hidden /> Get delivery prices for {order.id}</Button>
                </div>
              }
            />
          </div>
        </section>

        <footer className="flex flex-col gap-1 border-t pt-6 text-xs text-muted-foreground">
          <p>Delivery estimates come from <a className="underline underline-offset-4" href={core.LOGISTICS.site} target="_blank" rel="noopener noreferrer">{core.LOGISTICS.name}</a>, a separate demo site, from synthetic sample rates. Nothing is booked or paid.</p>
        </footer>
      </main>

      <AssistantLauncher open={assistantOpen} onOpen={() => setOpen(true)} label="Ask the assistant" />
      <AssistantPanel
        open={assistantOpen}
        onClose={closeAssistant}
        wide={assistant.wide}
        onWideChange={assistant.setWide}
        siteBase={siteBase}
        title="Nile Bean assistant"
        heading="Which order shall we price?"
        intro="I read your orders and, when you agree, ask TradeBridge Logistics for example delivery prices."
        suggestions={SUGGESTIONS}
        notice="Messages go to the AI provider you choose in Settings. Only the one-line request you approve goes to TradeBridge Logistics."
        onBoot={onBoot}
      />
    </div>
  )
}
