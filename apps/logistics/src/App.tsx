import { BotIcon, CircleHelpIcon, CircleXIcon, MapPinIcon, MessageCircleIcon, ShipIcon, TriangleAlertIcon, WalletIcon } from "lucide-react"
import { useCallback, useState } from "react"

import { ActivityLog, useActivity, type ActivityNames } from "@tradebridge/ui/agent/activity"
import { ActivityView } from "@tradebridge/ui/agent/activity-view"
import { AgentRecords } from "@tradebridge/ui/agent/agent-records"
import type { Booted } from "@tradebridge/ui/agent/agent-runtime"

import { Alert, AlertDescription, AlertTitle } from "@tradebridge/ui/components/alert"
import { Button } from "@tradebridge/ui/components/button"
import { ASSISTANT_ID, AssistantLauncher, AssistantPanel, useAssistantLayout, type Suggestion } from "@tradebridge/ui/agent/assistant-panel"
import { ThemeToggle } from "@tradebridge/ui/agent/theme-switch"
import { Card, CardContent } from "@tradebridge/ui/components/card"
import { CodeChip } from "@tradebridge/ui/kit/display/code-chip"
import { StatusBadge } from "@tradebridge/ui/kit/status-badge"
import { cn } from "@tradebridge/ui/lib/utils"

import { ShipmentForm } from "@/estimate/ShipmentForm"
import { useShipment } from "@/estimate/useShipment"
import { GenUIView } from "@/genui/registry"
import { core, siteBase } from "@/lib/core"

const NETWORK_URL = new URL("tradebridge_logistics", siteBase).href

const SUGGESTIONS: Suggestion[] = [
  { text: "I want to send 20 bags of green coffee to Nairobi next Monday.", icon: MapPinIcon },
  { text: "What is the cheapest way to send 1 tonne of roasted coffee to Mombasa?", icon: WalletIcon },
  { text: "What can you not do for me?", icon: CircleHelpIcon },
]

const SITE_NAMES = { [location.host]: "TradeBridge Logistics (this site)" }
const text = (v: unknown) => (typeof v === "string" ? v : "")
const ACTIONS: ActivityNames["actions"] = {
  website_get_logistics_profile: () => "Read this site's services and today's date",
  website_get_route_catalog: () => "Read the route catalogue",
  website_estimate_route_quote: (a) => `Worked out prices to ${text(a.destination) || "?"}`,
}
const NAMES: ActivityNames = { sites: SITE_NAMES, agents: { tradebridge_logistics_assistant: "TradeBridge Logistics assistant" }, actions: ACTIONS, partners: {} }
const describe = (tool: string, args?: Record<string, unknown>) => ACTIONS[tool]?.(args ?? {}) ?? tool
const showRecords = () => requestAnimationFrame(() => document.getElementById("agent-requests")?.scrollIntoView({ block: "start" }))

// One log per page, made when the runtime boots (StrictMode runs effects twice in development).
let activityLog: ActivityLog | null = null

export function App() {
  const [log, setLog] = useState<ActivityLog | null>(activityLog)
  const onBoot = useCallback((b: Booted) => setLog((activityLog ??= new ActivityLog(b.trace, NAMES))), [])
  const turns = useActivity(log)

  const shipment = useShipment()
  const assistant = useAssistantLayout()
  const assistantOpen = assistant.open
  const { setOpen } = assistant
  const openAssistant = () => setOpen(true)
  const closeAssistant = useCallback(() => {
    setOpen(false)
    // The launcher renders again only after this update, so focus it on the next frame.
    requestAnimationFrame(() => document.getElementById("assistant-launcher")?.focus())
  }, [setOpen])
  const launcher = { "aria-expanded": assistantOpen, "aria-controls": ASSISTANT_ID, onClick: openAssistant }

  return (
    // From lg the page makes room for the open assistant sheet (448px, or 768px widened) instead of hiding under it.
    <div className={cn("min-h-svh bg-surface-2 transition-[padding]", assistantOpen && (assistant.wide ? "lg:pr-192" : "lg:pr-112"))}>
      <p role="note" className="flex items-center justify-center gap-2 bg-warning-soft px-4 py-2 text-center text-sm font-semibold text-warning-foreground">
        <TriangleAlertIcon aria-hidden className="size-4 shrink-0" />
        {core.DEMO_NOTICE}
      </p>

      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground" aria-hidden>
              <ShipIcon className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="font-heading text-lg font-bold">TradeBridge Logistics</p>
              <p className="text-xs text-muted-foreground">A demo for coffee sellers. Not a real transport company.</p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-col gap-3">
          <h1 className="font-heading text-3xl font-bold sm:text-4xl">How much will it cost to send your coffee?</h1>
          <p className="text-base text-muted-foreground">
            Answer five short questions and see the price and arrival date of every way to send it, from Kampala to Nairobi or Mombasa. These are example prices from sample data, not real quotes. Nothing is booked.
          </p>
          <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center">
            <span className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground sm:flex" aria-hidden>
              <MessageCircleIcon className="size-5" />
            </span>
            <p className="min-w-0 flex-1 text-sm">Rather just say it? Tell the assistant in your own words and it fills in the form for you.</p>
            <Button variant="outline" className="w-full sm:w-auto" {...launcher}>
              <BotIcon aria-hidden /> Ask the assistant
            </Button>
          </div>
        </div>

        <Card>
          <CardContent className="py-2 sm:px-8 sm:py-4">
            <ShipmentForm input={shipment.input} error={shipment.fieldError} onChange={shipment.update} />
          </CardContent>
        </Card>

        <section id="estimate" aria-label="Estimate" aria-live="polite" className="flex min-w-0 scroll-mt-6 flex-col gap-4">
          {shipment.source === "assistant" && (
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <StatusBadge tone="info" icon={BotIcon}>From the assistant</StatusBadge>
              The form above now shows what it asked for. Change anything to work it out again.
            </div>
          )}
          {shipment.assistantRefusal && (
            <Alert variant="destructive">
              <CircleXIcon aria-hidden />
              <AlertTitle>The assistant's request could not be worked out</AlertTitle>
              <AlertDescription>{shipment.assistantRefusal.reason}</AlertDescription>
            </Alert>
          )}
          <GenUIView type="shipment_quote" data={shipment.result} />
        </section>

        <section id="agent-requests" aria-labelledby="agent-requests-heading" className="flex scroll-mt-6 flex-col gap-4">
          <h2 id="agent-requests-heading" className="font-heading text-xl font-bold">Requests from other sites' agents</h2>
          <div className="rounded-xl border bg-card p-5 sm:p-6">
            <AgentRecords describe={describe} onOpened={showRecords} />
          </div>
        </section>

        <section aria-labelledby="activity-heading" aria-live="polite" className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="activity-heading" className="font-heading text-xl font-bold">What this site's assistant did</h2>
            <p className="text-sm text-muted-foreground">Straight from the assistant's own trace, for questions asked on this page.</p>
          </div>
          <div className="rounded-xl border bg-card p-5 sm:p-6">
            <ActivityView
              turns={turns}
              siteNames={SITE_NAMES}
              onClear={() => log?.clear()}
              empty={<p className="text-sm text-muted-foreground">Nothing yet. Ask the assistant and each step appears here as it happens.</p>}
            />
          </div>
        </section>

        <footer className="flex flex-col gap-2 border-t pt-6 text-xs text-muted-foreground">
          <p className="caps">For partner websites</p>
          <p>Other agentic websites can ask for these estimates through this site's agent network, with their visitor's consent:</p>
          <CodeChip code={NETWORK_URL} what="agent network address" />
        </footer>
      </main>

      <AssistantLauncher open={assistantOpen} onOpen={() => setOpen(true)} label="Ask in your own words" />
      <AssistantPanel
        open={assistantOpen}
        onClose={closeAssistant}
        wide={assistant.wide}
        onWideChange={assistant.setWide}
        siteBase={siteBase}
        title="Ask the assistant"
        heading="Where is your coffee going?"
        intro="Tell me in your own words: where to, how many bags and when. I fill in the form and work out example prices from this demo's sample rates."
        suggestions={SUGGESTIONS}
        notice="Messages go to the AI provider you choose in Settings. The assistant can't book transport, take payments or clear customs."
        onBoot={onBoot}
      />
    </div>
  )
}
