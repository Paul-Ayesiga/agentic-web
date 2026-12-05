import { BotIcon, CircleHelpIcon, CircleXIcon, FileTextIcon, MessageCircleIcon, TriangleAlertIcon, UsersIcon } from "lucide-react"
import { useCallback, useState } from "react"

import { ActivityLog, useActivity, type ActivityNames } from "@tradebridge/ui/agent/activity"
import { ActivityView } from "@tradebridge/ui/agent/activity-view"
import { AgentRecords } from "@tradebridge/ui/agent/agent-records"
import type { Booted } from "@tradebridge/ui/agent/agent-runtime"
import { AssistantLauncher, AssistantPanel, ASSISTANT_ID, useAssistantLayout, type Suggestion } from "@tradebridge/ui/agent/assistant-panel"
import { ThemeToggle } from "@tradebridge/ui/agent/theme-switch"
import { Alert, AlertDescription, AlertTitle } from "@tradebridge/ui/components/alert"
import { Button } from "@tradebridge/ui/components/button"
import { Card, CardContent } from "@tradebridge/ui/components/card"
import { CodeChip } from "@tradebridge/ui/kit/display/code-chip"
import { StatusBadge } from "@tradebridge/ui/kit/status-badge"
import { cn } from "@tradebridge/ui/lib/utils"

import { Results } from "@/genui/Results"
import { core, siteBase } from "@/lib/core"
import { LotForm } from "@/search/LotForm"
import { useSearch } from "@/search/useSearch"

const NETWORK_URL = new URL("buyer_exchange", siteBase).href

const SUGGESTIONS: Suggestion[] = [
  { text: "Which buyers match 500 kg of green coffee for Nairobi?", icon: UsersIcon },
  { text: "Draft an RFQ to the best match for 800 kg of green coffee to Mombasa, leaving next Friday.", icon: FileTextIcon },
  { text: "What can you not do for me?", icon: CircleHelpIcon },
]

const SITE_NAMES = { [location.host]: "TradeBridge Buyer Exchange (this site)" }
const text = (v: unknown) => (typeof v === "string" ? v : "")
const ACTIONS: ActivityNames["actions"] = {
  website_get_buyer_exchange_profile: () => "Read this site's markets and today's date",
  website_search_buyers: (a) => `Matched sample buyers in ${text(a.destination) || "?"}`,
  website_draft_rfq: (a) => `Drafted an RFQ to ${text(a.buyerId) || "?"} (not sent)`,
}
const NAMES: ActivityNames = {
  sites: SITE_NAMES,
  agents: { buyer_matcher: "Buyer matcher", rfq_preparer: "RFQ preparer" },
  actions: ACTIONS,
  partners: {},
}
const describe = (tool: string, args?: Record<string, unknown>) => ACTIONS[tool]?.(args ?? {}) ?? tool
const showRecords = () => requestAnimationFrame(() => document.getElementById("agent-requests")?.scrollIntoView({ block: "start" }))

// One log per page, made when the runtime boots (StrictMode runs effects twice in development).
let activityLog: ActivityLog | null = null

export function App() {
  const [log, setLog] = useState<ActivityLog | null>(activityLog)
  const onBoot = useCallback((b: Booted) => setLog((activityLog ??= new ActivityLog(b.trace, NAMES))), [])
  const turns = useActivity(log)

  const search = useSearch()
  const assistant = useAssistantLayout()
  const { open: assistantOpen, setOpen } = assistant
  const closeAssistant = useCallback(() => {
    setOpen(false)
    // The launcher renders again only after this update, so focus it on the next frame.
    requestAnimationFrame(() => document.getElementById("assistant-launcher")?.focus())
  }, [setOpen])
  const launcher = { "aria-expanded": assistantOpen, "aria-controls": ASSISTANT_ID, onClick: () => setOpen(true) }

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
              <UsersIcon className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="font-heading text-lg font-bold">TradeBridge Buyer Exchange</p>
              <p className="text-xs text-muted-foreground">A demo for coffee sellers. Every buyer here is fictional.</p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-col gap-3">
          <h1 className="font-heading text-3xl font-bold sm:text-4xl">Who might buy your coffee?</h1>
          <p className="text-base text-muted-foreground">
            Describe your lot and see which sample buyers in Nairobi and Mombasa match it, and why. Pick one to get a request for quotation drafted for you to review. The buyers are fictional, and nothing is ever sent.
          </p>
          <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center">
            <span className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground sm:flex" aria-hidden>
              <MessageCircleIcon className="size-5" />
            </span>
            <p className="min-w-0 flex-1 text-sm">Rather just say it? Tell the assistant about your lot and it fills in the form for you.</p>
            <Button variant="outline" className="w-full sm:w-auto" {...launcher}>
              <BotIcon aria-hidden /> Ask the assistant
            </Button>
          </div>
        </div>

        <Card>
          <CardContent className="py-2 sm:px-8 sm:py-4">
            <LotForm lot={search.lot} onChange={search.update} />
          </CardContent>
        </Card>

        <section id="matches" aria-label="Matching buyers" aria-live="polite" className="flex min-w-0 scroll-mt-6 flex-col gap-4">
          {search.source === "assistant" && (
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <StatusBadge tone="info" icon={BotIcon}>From the assistant</StatusBadge>
              The form above now shows what it asked for. Change anything to match again.
            </div>
          )}
          {search.assistantRefusal && (
            <Alert variant="destructive">
              <CircleXIcon aria-hidden />
              <AlertTitle>The assistant's request could not be matched</AlertTitle>
              <AlertDescription>{search.assistantRefusal.reason}</AlertDescription>
            </Alert>
          )}
          <Results search={search.search} draft={search.draft} selected={search.lot.buyerId} onDraft={(buyerId) => search.update({ buyerId })} />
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
          <p>Other agentic websites can ask for matches and drafts through this site's agent network, with their visitor's consent:</p>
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
        heading="Who should see your coffee?"
        intro="Tell me about your lot: which city, what coffee and how much. I show which sample buyers match and why, and can draft a request for quotation. The buyers are fictional and nothing is sent."
        suggestions={SUGGESTIONS}
        notice="Messages go to the AI provider you choose in Settings. The assistant can't contact buyers or send anything."
        onBoot={onBoot}
      />
    </div>
  )
}
