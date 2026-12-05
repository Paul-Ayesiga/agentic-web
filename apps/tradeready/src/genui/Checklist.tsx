import { ArrowUpRightIcon, CircleCheckIcon, CircleHelpIcon, CircleXIcon, ClipboardListIcon, FileSearchIcon, MessageCircleQuestionIcon, ScaleIcon, type LucideIcon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@tradebridge/ui/components/alert"
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@tradebridge/ui/components/card"
import { Segmented } from "@tradebridge/ui/kit/fields/segmented"
import { EmptyState } from "@tradebridge/ui/kit/states"
import { StatusBadge, type Tone } from "@tradebridge/ui/kit/status-badge"
import { formatDate, formatDateTime, formatNumber } from "@tradebridge/ui/lib/format"

import { readinessSchema, refusalSchema, type Answer, type Readiness, type ReadinessItem, type Source, type Status } from "./schemas"

/** Each plan status, in words a seller reads at a glance. Order is the order lines are worth looking at. */
export const STATUS_VIEW: Record<Status, { label: string; tone: Tone; icon: LucideIcon }> = {
  unknown: { label: "Unknown: check first", tone: "destructive", icon: CircleHelpIcon },
  source_check_needed: { label: "Check with the authority", tone: "warning", icon: FileSearchIcon },
  user_input_needed: { label: "Your answer needed", tone: "info", icon: MessageCircleQuestionIcon },
  prepared: { label: "Ready (you said)", tone: "success", icon: CircleCheckIcon },
  not_applicable: { label: "Not needed", tone: "muted", icon: CircleXIcon },
}
const ORDER = Object.keys(STATUS_VIEW) as Status[]

const ANSWER_OPTIONS = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "not_sure", label: "Not sure" },
] as const

/** One official page: agency, linked title, what it says, and when this site read it. */
export function SourceLine({ source, compact = false }: { source: Source; compact?: boolean }) {
  return (
    <li className="flex flex-col gap-1 text-sm">
      <a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-1 font-medium text-primary underline-offset-4 hover:underline">
        {source.title} <ArrowUpRightIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
      </a>
      <span className="text-muted-foreground">{source.agency}</span>
      {!compact && <span>{source.says}</span>}
      <span className="text-xs text-muted-foreground">
        Read {formatDate(source.checkedAt)}{source.pageDate ? ` · page shows: ${source.pageDate}` : ""}
      </span>
    </li>
  )
}

function Line({ item, onAnswer, compact }: { item: ReadinessItem; onAnswer?: (id: string, answer: Answer) => void; compact: boolean }) {
  const view = STATUS_VIEW[item.status]
  // A partner's embed shows each line in a few rows; the open questions keep their explanation and caveats.
  const open = item.status === "unknown" || item.status === "source_check_needed"
  if (compact && !open) {
    return (
      <li className="flex flex-col gap-1.5 rounded-xl border p-3" data-status={item.status}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="min-w-0 text-sm font-semibold">{item.title}</p>
          <StatusBadge tone={view.tone} icon={view.icon}>{view.label}</StatusBadge>
        </div>
        {item.nextStep && <p className="text-sm text-muted-foreground">{item.nextStep}</p>}
        <p className="text-xs text-muted-foreground">Source: {[...new Set(item.sources.map((s) => s.agency))].join("; ")}</p>
      </li>
    )
  }
  return (
    <li className="flex flex-col gap-3 rounded-xl border p-4" data-status={item.status}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="min-w-0 font-semibold">{item.title}</p>
        <StatusBadge tone={view.tone} icon={view.icon}>{view.label}</StatusBadge>
      </div>
      <p className="text-sm">{item.applicability}</p>
      <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
        <dt className="text-muted-foreground">Who</dt>
        <dd>{item.who}</dd>
        {item.nextStep && (
          <>
            <dt className="text-muted-foreground">Next step</dt>
            <dd>{item.nextStep}</dd>
          </>
        )}
      </dl>
      {item.question && onAnswer && (
        <div className="flex flex-col gap-2">
          <p id={`q-${item.id}`} className="text-sm font-medium">{item.question}</p>
          <Segmented size="sm" aria-labelledby={`q-${item.id}`} options={ANSWER_OPTIONS} value={item.answer ?? "not_sure"} onValueChange={(answer) => onAnswer(item.id, answer)} />
        </div>
      )}
      {item.caveats.length > 0 && (
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-muted-foreground">
          {item.caveats.map((c) => <li key={c}>{c}</li>)}
        </ul>
      )}
      {item.sources.length > 0 ? (
        <details className="text-sm" open={!compact}>
          <summary className="cursor-pointer font-medium">{item.sources.length === 1 ? "Official source" : `${item.sources.length} official sources`}</summary>
          <ul className="mt-2 flex flex-col gap-3 border-l-2 pl-3">{item.sources.map((s) => <SourceLine key={s.id} source={s} compact={compact} />)}</ul>
        </details>
      ) : (
        <p className="text-sm font-medium text-warning-foreground">No official source found yet.</p>
      )}
    </li>
  )
}

/**
 * A validated assess_readiness result: a count per status, then every line grouped by stage, each with its status,
 * who acts, the next step, the visitor's question and the official pages it rests on. `onAnswer` is for this site's
 * own page; a partner's embed is read-only and `compact`.
 */
export function Checklist({ data, onAnswer, compact = false }: { data: Readiness; onAnswer?: (id: string, answer: Answer) => void; compact?: boolean }) {
  const { request } = data
  const stages = [...new Set(data.items.map((i) => i.stage))]
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading text-2xl font-bold">Readiness checklist</CardTitle>
        <CardDescription className="text-sm">
          {formatNumber(request.quantityKg)} kg of {request.commodityLabel.toLowerCase()}, {request.origin} to {request.destination}
          {request.shipDate ? `, leaving ${request.shipDate.weekday} ${formatDate(request.shipDate.date)} (${request.shipDate.daysFromToday === 0 ? "today" : `in ${request.shipDate.daysFromToday} days`})` : ""}
        </CardDescription>
        <CardAction>
          <StatusBadge tone="warning" icon={ScaleIcon}>Guidance only</StatusBadge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <ul className="flex flex-wrap gap-2" aria-label="Lines by status">
          {ORDER.filter((s) => data.summary[s]).map((s) => (
            <li key={s}><StatusBadge tone={STATUS_VIEW[s].tone} icon={STATUS_VIEW[s].icon}>{data.summary[s]} · {STATUS_VIEW[s].label}</StatusBadge></li>
          ))}
        </ul>
        {stages.map((stage) => (
          <section key={stage} aria-label={stage} className="flex flex-col gap-3">
            <h3 className="caps text-muted-foreground">{stage}</h3>
            <ul className="flex flex-col gap-3">
              {data.items.filter((i) => i.stage === stage).map((item) => <Line key={item.id} item={item} onAnswer={onAnswer} compact={compact} />)}
            </ul>
          </section>
        ))}
        <details className="text-sm" open={!compact}>
          <summary className="cursor-pointer font-medium">How this checklist is made, and what it is not</summary>
          <div className="mt-3 flex flex-col gap-2 text-muted-foreground">
            <p>{data.method}</p>
            <ul className="flex list-disc flex-col gap-1 pl-5">{data.disclaimer.map((d) => <li key={d}>{d}</li>)}</ul>
          </div>
        </details>
      </CardContent>
      <CardFooter className="flex flex-wrap gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <span className="font-semibold text-warning-foreground">{data.notice}</span>
        <span aria-hidden>·</span>
        <span>Catalogue <span className="font-mono">{data.catalogueVersion}</span></span>
        <span aria-hidden>·</span>
        <span>Checked {formatDateTime(data.assessedAt)}</span>
      </CardFooter>
    </Card>
  )
}

/** A checklist result, rendered only when it parses; a refusal says what is missing. */
export function ChecklistResult({ result, onAnswer, compact = false }: { result: unknown; onAnswer?: (id: string, answer: Answer) => void; compact?: boolean }) {
  const refused = refusalSchema.safeParse(result)
  if (refused.success) return <EmptyState icon={ClipboardListIcon} title="Complete the shipment to see the checklist" description={refused.data.reason} />
  const parsed = readinessSchema.safeParse(result)
  if (!parsed.success) {
    console.error("The checklist failed validation", parsed.error.issues)
    return (
      <Alert variant="destructive">
        <CircleXIcon aria-hidden />
        <AlertTitle>The checklist could not be shown</AlertTitle>
        <AlertDescription>Change any detail of the shipment to check again.</AlertDescription>
      </Alert>
    )
  }
  return <Checklist data={parsed.data} onAnswer={onAnswer} compact={compact} />
}
