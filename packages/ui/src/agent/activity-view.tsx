import {
  BotIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  CircleSlashIcon,
  DownloadIcon,
  GlobeIcon,
  HandIcon,
  LoaderCircleIcon,
  PlayIcon,
  SendIcon,
  ShieldCheckIcon,
  WrenchIcon,
  type LucideIcon,
} from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "../components/button"
import { StatusBadge, type Tone } from "../kit/status-badge"
import { formatNumber } from "../lib/format"
import { cn } from "../lib/utils"
import type { Step, StepKind, StepStatus, Turn } from "./activity"

const KIND_ICON: Record<StepKind, LucideIcon> = {
  agent: BotIcon,
  action: WrenchIcon,
  partner: SendIcon,
  consent: ShieldCheckIcon,
  fetch: GlobeIcon,
  remote: PlayIcon,
  limit: CircleSlashIcon,
}

const STATUS: Record<StepStatus, [Tone, LucideIcon, string]> = {
  running: ["info", LoaderCircleIcon, "Working"],
  waiting: ["warning", HandIcon, "Waiting for you"],
  allowed: ["success", CircleCheckIcon, "You allowed it"],
  declined: ["muted", CircleSlashIcon, "You declined"],
  done: ["success", CircleCheckIcon, "Done"],
  error: ["destructive", CircleAlertIcon, "Did not work"],
}

const seconds = (ms?: number) => (ms === undefined ? "" : ms < 1000 ? `${formatNumber(Math.round(ms))} ms` : `${formatNumber(Math.round(ms / 100) / 10)} s`)

function SiteChip({ host, names }: { host?: string; names: Record<string, string> }) {
  if (!host) return null
  return (
    <span className="inline-flex max-w-full items-center gap-1 self-start rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
      <GlobeIcon aria-hidden className="size-3 shrink-0" />
      <span className="truncate">{names[host] ? `${names[host]} · ${host}` : host}</span>
    </span>
  )
}

function Args({ args }: { args?: Record<string, unknown> }) {
  const entries = Object.entries(args ?? {}).filter(([, v]) => v !== undefined && v !== "" && !(Array.isArray(v) && v.length === 0))
  if (!entries.length) return null
  return (
    <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 rounded-md bg-muted px-3 py-2 font-mono text-xs">
      {entries.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="break-words">{Array.isArray(v) ? v.join(", ") : String(v)}</dd>
        </div>
      ))}
    </dl>
  )
}

function StepRow({ step, names, extra }: { step: Step; names: Record<string, string>; extra?: ReactNode }) {
  const Icon = KIND_ICON[step.kind]
  const [tone, StatusIcon, word] = STATUS[step.status]
  return (
    <li className="group relative flex gap-3 pb-5 last:pb-0">
      {/* The line joining the steps. */}
      <span aria-hidden className="absolute top-9 bottom-0 left-4 w-px bg-border group-last:hidden" />
      <span aria-hidden className={cn("relative flex size-8 shrink-0 items-center justify-center rounded-full",
        step.kind === "consent" ? "bg-warning-soft text-warning-foreground" : step.kind === "partner" || step.kind === "remote" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>
        <Icon className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="text-sm font-medium">{step.title}</p>
          <StatusBadge tone={tone} icon={StatusIcon}>{word}</StatusBadge>
          {step.ms !== undefined && <span className="text-xs text-muted-foreground tabular">{seconds(step.ms)}</span>}
        </div>
        <SiteChip host={step.site} names={names} />
        {step.detail && <p className={cn("text-sm text-muted-foreground", (step.kind === "partner" || step.kind === "consent") && "rounded-md border-l-2 border-primary/40 bg-muted px-3 py-2 text-foreground")}>{step.detail}</p>}
        <Args args={step.args} />
        {step.answer !== undefined && (
          <div className="mt-1 flex flex-col gap-1">
            <p className="text-xs font-medium text-muted-foreground">Their answer</p>
            {step.answer
              ? <p className="rounded-md bg-muted px-3 py-2 text-sm whitespace-pre-wrap">{step.answer.replace(/\*\*|`/g, "")}</p>
              : <p className="text-sm text-destructive">No text came back, so the assistant had nothing to pass on.</p>}
          </div>
        )}
        {step.preview && step.kind !== "agent" && step.answer === undefined && (
          <details className="text-xs text-muted-foreground">
            <summary className="cursor-pointer">What came back (first characters)</summary>
            <p className="mt-1 font-mono break-words">{step.preview}</p>
          </details>
        )}
        {extra}
      </div>
    </li>
  )
}

/**
 * The agent activity inspector: every question to the assistant as a timeline of what really happened, from the
 * runtime's own trace. `extra` adds something under a step, such as a link to a partner's full result.
 */
export function ActivityView({
  turns,
  siteNames,
  onDownload,
  extra,
  empty,
}: {
  turns: Turn[]
  siteNames: Record<string, string>
  onDownload?: () => void
  extra?: (step: Step) => ReactNode
  empty: ReactNode
}) {
  if (!turns.length) return <>{empty}</>
  return (
    <div className="flex flex-col gap-6">
      {[...turns].reverse().map((turn, i) => (
        <section key={turn.id} aria-label={`Question: ${turn.question}`} className={cn("flex flex-col gap-4", i > 0 && "border-t pt-6 opacity-80")}>
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium text-muted-foreground caps">{i === 0 ? "Latest question" : "Earlier question"}</p>
            <p className="text-base font-semibold">“{turn.question}”</p>
            <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              <StatusBadge tone={turn.status === "running" ? "info" : turn.status === "error" ? "destructive" : "success"}
                icon={turn.status === "running" ? LoaderCircleIcon : turn.status === "error" ? CircleAlertIcon : CircleCheckIcon}>
                {turn.status === "running" ? "Working" : turn.status === "error" ? "Stopped with an error" : `Answered${turn.ms ? ` in ${seconds(turn.ms)}` : ""}`}
              </StatusBadge>
              <span className="rounded-md bg-muted px-2 py-0.5 tabular">{formatNumber(turn.modelCalls)} AI {turn.modelCalls === 1 ? "call" : "calls"}</span>
              <span className="rounded-md bg-muted px-2 py-0.5">{turn.sites.length} {turn.sites.length === 1 ? "site" : "sites"}: {turn.sites.map((h) => siteNames[h] ?? h).join(", ")}</span>
            </div>
          </div>
          <ol className="flex flex-col">
            {turn.steps.map((step) => <StepRow key={step.id} step={step} names={siteNames} extra={extra?.(step)} />)}
          </ol>
        </section>
      ))}
      {onDownload && (
        <Button variant="outline" size="sm" className="self-start" onClick={onDownload}>
          <DownloadIcon /> Download the full trace (JSON)
        </Button>
      )}
    </div>
  )
}
