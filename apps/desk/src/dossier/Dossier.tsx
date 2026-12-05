import { CircleHelpIcon, InfoIcon, LockIcon, PrinterIcon, Trash2Icon, TriangleAlertIcon, type LucideIcon } from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"

import type { Turn } from "@tradebridge/ui/agent/activity"
import { Button } from "@tradebridge/ui/components/button"
import { Checkbox } from "@tradebridge/ui/components/checkbox"
import { Input } from "@tradebridge/ui/components/input"
import { Textarea } from "@tradebridge/ui/components/textarea"
import { Facts } from "@tradebridge/ui/kit/display/facts"
import { DisplayMoney, RateNote } from "@tradebridge/ui/kit/currency"
import { StatusBadge, type Tone } from "@tradebridge/ui/kit/status-badge"
import { formatDate, formatDateTime, formatNumber } from "@tradebridge/ui/lib/format"

import { core, dossier } from "@/lib/core"

type Source = { agency: string; title: string; url: string; checkedAt: string }
type Flag = { kind: "unknown" | "risk" | "missing" | "assumption"; text: string; from: string; sources: Source[] }
type Section<T> = { partner: string; site: string; state: "not_asked" } | { partner: string; site: string; state: "other_brief"; receivedAt: string } | ({ partner: string; site: string; state: "ready"; notice: string; version: string; computedAt: string; receivedAt: string } & T)
type Logistics = { currency: string; options: { name: string; mode: string; via: string | null; totalMinor: number; transitDays: { min: number; max: number }; arrival: { earliest: string; latest: string } }[] }
type Buyers = { matches: { buyerId: string; label: string; kind: string; city: string; basedIn: string | null; fit: string; reasons: string[] }[] }
type Readiness = { items: { id: string; stage: string; title: string; status: string; who: string; nextStep: string | null; sources: Source[]; demo: boolean }[]; disclaimer: string[] }
type Rfq = { state: "not_drafted" } | { state: "draft" | "reviewed"; buyerId: string; buyerLabel: string; subject: string; body: string; edited: boolean; reviewedAt: string | null; placeholdersLeft: string[]; notes: string[] }
type Brief = Extract<ReturnType<typeof core.validateBrief>, { ok: true }>["brief"]
type Ready = { ready: true; notice: string; generatedAt: string; brief: Brief; flags: Flag[]; sections: { logistics: Section<Logistics>; buyers: Section<Buyers>; readiness: Section<Readiness>; rfq: Rfq } }
type NotReady = { ready: false; reason: string; issues: { field: string; reason: string }[] }

/** The dossier for the brief on the page, composed again whenever a partner result, the RFQ review or the brief changes. */
export function useDossier() {
  const [, setTick] = useState(0)
  useEffect(() => {
    const bump = () => setTick((n) => n + 1)
    window.addEventListener(dossier.DOSSIER_EVENT, bump)
    window.addEventListener(core.BRIEF_EVENT, bump)
    return () => {
      window.removeEventListener(dossier.DOSSIER_EVENT, bump)
      window.removeEventListener(core.BRIEF_EVENT, bump)
    }
  }, [])
  // composeDossier is plain JS; its shape is checked there, and described here for the page.
  return dossier.composeDossier() as unknown as Ready | NotReady
}

const FLAGS: { kind: Flag["kind"]; title: string; tone: Tone; icon: LucideIcon }[] = [
  { kind: "unknown", title: "Check these before you commit", tone: "destructive", icon: CircleHelpIcon },
  { kind: "risk", title: "Watch out", tone: "warning", icon: TriangleAlertIcon },
  { kind: "missing", title: "Not answered yet", tone: "info", icon: InfoIcon },
  { kind: "assumption", title: "Assumed", tone: "muted", icon: InfoIcon },
]
const STATUS: Record<string, [string, Tone]> = {
  unknown: ["Check first", "destructive"],
  source_check_needed: ["Ask the authority", "warning"],
  user_input_needed: ["Needs your answer", "info"],
  prepared: ["Ready (you said)", "success"],
  not_applicable: ["Not needed", "muted"],
}

const possessive = (name: string) => (name.endsWith("s") ? `${name}'` : `${name}'s`)

function SourceLinks({ sources }: { sources: Source[] }) {
  if (!sources.length) return null
  return (
    <ul className="flex flex-col gap-1 text-xs">
      {sources.map((s) => (
        <li key={s.url}>
          <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline-offset-4 hover:underline">{s.title}</a>
          <span className="text-muted-foreground"> · {s.agency} · read {formatDate(s.checkedAt)}</span>
          <span className="hidden print:inline text-muted-foreground"> · {s.url}</span>
        </li>
      ))}
    </ul>
  )
}

/** One part of the dossier, with where it came from; a part not yet asked, or asked for another brief, says so. */
function Part({ title, label, tone, section, children }: { title: string; label: string; tone: Tone; section: Section<object>; children?: ReactNode }) {
  return (
    <section className="dossier-part flex flex-col gap-3 border-t pt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-lg font-bold">{title}</h3>
        <StatusBadge tone={section.state === "ready" ? tone : "muted"}>{section.state === "ready" ? label : "Not included"}</StatusBadge>
      </div>
      {section.state === "ready" ? (
        <>
          {children}
          <p className="text-xs text-muted-foreground">
            From {possessive(section.partner)} own page ({new URL(section.site).host}) · <span className="font-mono">{section.version}</span> · worked out {formatDateTime(section.computedAt)} · <span className="font-semibold text-warning-foreground">{section.notice}</span>
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          {section.state === "not_asked" ? `${section.partner} has not been asked about this brief.` : `${possessive(section.partner)} last result was for a different brief.`} Ask it in step 2 and its answer is added here.
        </p>
      )}
    </section>
  )
}

/** The visitor's review of the draft RFQ. Edits and the reviewed mark stay in this browser; nothing is sent. */
function RfqEditor({ rfq }: { rfq: Extract<Rfq, { buyerId: string }> }) {
  const save = (changes: Partial<{ subject: string; body: string; reviewed: boolean }>) =>
    dossier.saveRfqReview({ buyerId: rfq.buyerId, subject: rfq.subject, body: rfq.body, reviewed: rfq.state === "reviewed", ...changes })
  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Subject
        <Input name="rfq-subject" value={rfq.subject} onChange={(e) => save({ subject: e.target.value, reviewed: false })} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Message
        <Textarea name="rfq-body" value={rfq.body} rows={12} onChange={(e) => save({ body: e.target.value, reviewed: false })} />
      </label>
      <label className="flex items-start gap-2 text-sm">
        <Checkbox checked={rfq.state === "reviewed"} onCheckedChange={(reviewed) => save({ reviewed })} className="mt-0.5" />
        <span>I have read this draft and checked every fact in it. <span className="text-muted-foreground">It still is not sent: you send it yourself, from your own email.</span></span>
      </label>
    </div>
  )
}

/** The whole dossier. On screen it holds the RFQ editor; printed, the same content as plain text. */
function DossierDocument({ d, trace, editable }: { d: Ready; trace: { at: string; site: string; title: string; status: string }[]; editable: boolean }) {
  const { brief, sections, flags } = d
  const { logistics, buyers, readiness, rfq } = sections
  return (
    <article aria-labelledby={editable ? "dossier-heading" : undefined} className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h2 id={editable ? "dossier-heading" : undefined} className="font-heading text-2xl font-bold">Trade summary</h2>
        <p className="text-sm text-muted-foreground">
          {core.BUSINESS.name} · {formatNumber(brief.quantityKg)} kg {brief.commodityLabel.toLowerCase()}, {brief.origin.city} to {brief.destination.city}, {brief.destination.country} · made {formatDateTime(d.generatedAt)}
        </p>
        <p className="rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning-foreground"><span className="font-semibold">Demo with a fictional business and sample data. Nothing is booked or sent.</span> Prices are examples, the buyers are made up, and the papers list is guidance, not legal advice or a customs guarantee.</p>
      </header>

      <section className="dossier-part flex flex-col gap-3">
        <h3 className="font-heading text-lg font-bold">Your coffee</h3>
        <Facts
          facts={[
            ["Route", `${brief.origin.city} to ${brief.destination.city}, ${brief.destination.country}`],
            ["Coffee", brief.commodityLabel],
            ["Amount", `${formatNumber(brief.quantityKg)} kg (about ${formatNumber(brief.bags)} bags)`],
            ["Leaves", `${brief.shipDate.weekday}, ${formatDate(brief.shipDate.date)}`],
            ["Extra care", brief.handling.length ? brief.handling.map((h) => h.label).join(", ") : "None"],
            ["Worth (private, never sent)", brief.declaredValue ? <DisplayMoney key="v" minor={brief.declaredValue.minor} currency={brief.declaredValue.currency} /> : "Not given"],
          ]}
        />
      </section>

      <section className="dossier-part flex flex-col gap-4 border-t pt-5">
        <h3 className="font-heading text-lg font-bold">What to check</h3>
        <p className="text-sm text-muted-foreground">Picked out from the answers below by fixed rules. Nothing here is decided for you.</p>
        {FLAGS.map((g) => {
          const these = flags.filter((f) => f.kind === g.kind)
          if (!these.length) return null
          return (
            <div key={g.kind} className="flex flex-col gap-2">
              <StatusBadge tone={g.tone} icon={g.icon}>{g.title} · {these.length}</StatusBadge>
              <ul className="flex flex-col gap-2">
                {these.map((f) => (
                  <li key={f.text} className="flex flex-col gap-1 rounded-lg border p-3 text-sm">
                    <span>{f.text}</span>
                    <span className="text-xs text-muted-foreground">From {f.from}</span>
                    <SourceLinks sources={f.sources} />
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </section>

      <Part title="Transport" label="Example prices" tone="warning" section={logistics}>
        {logistics.state === "ready" && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr><th className="py-1 pr-3 font-medium">Option</th><th className="py-1 pr-3 font-medium">Days</th><th className="py-1 pr-3 font-medium">Arrives</th><th className="py-1 text-right font-medium">Estimate</th></tr>
              </thead>
              <tbody>
                {logistics.options.map((o) => (
                  <tr key={o.name} className="border-t">
                    <td className="py-2 pr-3"><span className="font-medium">{o.name}</span><span className="block text-xs text-muted-foreground">{o.mode}{o.via ? ` via ${o.via}` : ""}</span></td>
                    <td className="py-2 pr-3 tabular-nums">{o.transitDays.min}–{o.transitDays.max}</td>
                    <td className="py-2 pr-3">{formatDate(o.arrival.earliest)} – {formatDate(o.arrival.latest)}</td>
                    <td className="py-2 text-right tabular-nums"><DisplayMoney minor={o.totalMinor} currency={logistics.currency} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <RateNote from={logistics.currency} />
          </div>
        )}
      </Part>

      <Part title="Possible buyers" label="Fictional buyers" tone="warning" section={buyers}>
        {buyers.state === "ready" && (
          <ul className="flex flex-col gap-2">
            {buyers.matches.map((m) => (
              <li key={m.buyerId} className="flex flex-col gap-1 rounded-lg border p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">{m.label} <span className="font-normal text-muted-foreground">· {m.kind}, {m.basedIn ?? m.city}</span></span>
                  <StatusBadge tone={m.fit === "strong" ? "success" : "info"}>{m.fit === "strong" ? "Strong fit" : "Partial fit"} · demo</StatusBadge>
                </div>
                <ul className="list-disc pl-5 text-muted-foreground">{m.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
              </li>
            ))}
          </ul>
        )}
      </Part>

      <section className="dossier-part flex flex-col gap-3 border-t pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading text-lg font-bold">Message to a buyer (draft)</h3>
          {rfq.state === "not_drafted" ? <StatusBadge tone="muted">Not included</StatusBadge> : (
            <div className="flex flex-wrap gap-2">
              <StatusBadge tone="muted" icon={LockIcon}>Not sent</StatusBadge>
              <StatusBadge tone={rfq.state === "reviewed" ? "success" : "warning"}>{rfq.state === "reviewed" ? `Reviewed by you${rfq.reviewedAt ? `, ${formatDateTime(rfq.reviewedAt)}` : ""}` : "Needs your review"}</StatusBadge>
            </div>
          )}
        </div>
        {rfq.state === "not_drafted" ? (
          <p className="text-sm text-muted-foreground">No message drafted yet. In step 2, choose "Draft a message" under Possible buyers.</p>
        ) : (
          <>
            <p className="text-sm">To <span className="font-medium">{rfq.buyerLabel}</span>, a fictional buyer that cannot be contacted. Written by TradeBridge Buyer Exchange{rfq.edited ? ", changed by you" : ""}. Fill in the parts in [brackets].</p>
            {editable ? <RfqEditor rfq={rfq} /> : (
              <div className="flex flex-col gap-2 rounded-lg border p-3">
                <p className="text-sm font-semibold">{rfq.subject}</p>
                <p className="text-sm whitespace-pre-wrap">{rfq.body}</p>
              </div>
            )}
            {rfq.notes.length > 0 && <ul className="list-disc pl-5 text-sm text-muted-foreground">{rfq.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
          </>
        )}
      </section>

      <Part title="Papers you need" label="Guidance only" tone="warning" section={readiness}>
        {readiness.state === "ready" && (
          <>
            <ul className="flex flex-col gap-2">
              {readiness.items.map((i) => {
                const [label, tone] = STATUS[i.status] ?? ["Unknown", "muted"]
                return (
                  <li key={i.id} className="flex flex-col gap-1.5 rounded-lg border p-3 text-sm">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <span className="min-w-0 font-medium">{i.title}</span>
                      <span className="flex flex-wrap gap-1.5">{i.demo && <StatusBadge tone="muted">Demo example</StatusBadge>}<StatusBadge tone={tone}>{label}</StatusBadge></span>
                    </div>
                    <span className="text-muted-foreground">{i.stage} · {i.who}</span>
                    {i.nextStep && <span>{i.nextStep}</span>}
                    {i.sources.length ? <SourceLinks sources={i.sources} /> : <span className="text-xs font-medium text-warning-foreground">{i.demo ? "Demo example: no official source behind it." : "No official source found yet."}</span>}
                  </li>
                )
              })}
            </ul>
            <ul className="list-disc pl-5 text-xs text-muted-foreground">{readiness.disclaimer.map((t) => <li key={t}>{t}</li>)}</ul>
          </>
        )}
      </Part>

      <section className="dossier-part flex flex-col gap-3 border-t pt-5">
        <h3 className="font-heading text-lg font-bold">What the assistants did</h3>
        <p className="text-sm text-muted-foreground">From the assistant's own log in this browser: each request to a partner site and each step, in order.</p>
        {trace.length ? (
          <ol className="flex flex-col gap-1 text-sm">
            {trace.map((t, n) => (
              <li key={n} className="grid grid-cols-[auto_1fr] gap-x-3">
                <span className="text-xs text-muted-foreground tabular-nums">{t.at ? formatDateTime(t.at) : ""}</span>
                <span><span className="font-medium">{t.site}</span>: {t.title} <span className="text-muted-foreground">({t.status})</span></span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted-foreground">The assistant was not used for this summary.</p>
        )}
      </section>
    </article>
  )
}

const STEP_STATUS: Record<string, string> = { done: "done", error: "failed", declined: "you declined", allowed: "you allowed", auto: "allowed", waiting: "waiting", running: "running" }

/**
 * The Dossier tab: the brief, each partner's result for it, the flags, the RFQ to review and the contributing sites.
 * Export makes a PDF with the browser's own print dialog, from a copy of the dossier that only print shows.
 */
export function DossierPanel({ turns, siteNames }: { turns: Turn[]; siteNames: Record<string, string> }) {
  const d = useDossier()
  if (!d.ready) {
    return (
      <section aria-labelledby="dossier-heading" className="flex flex-col gap-3">
        <h2 id="dossier-heading" className="font-heading text-xl font-bold">Trade summary</h2>
        <p className="text-sm">{d.reason}</p>
        <ul className="list-disc pl-5 text-sm">{d.issues.map((i) => <li key={i.field}>{i.reason}</li>)}</ul>
      </section>
    )
  }
  const trace = turns.flatMap((turn) =>
    turn.steps
      .filter((s) => s.kind === "partner" || (s.kind === "action" && s.tool))
      .map((s) => ({ at: turn.at ?? "", site: siteNames[s.site ?? ""] ?? s.site ?? "", title: s.title, status: STEP_STATUS[s.status] ?? s.status })),
  )
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Button size="lg" onClick={() => window.print()}><PrinterIcon aria-hidden /> Print or save as PDF</Button>
        <Button variant="ghost" size="lg" onClick={() => dossier.clearDossier()}><Trash2Icon aria-hidden /> Clear the answers</Button>
      </div>
      <p className="text-sm text-muted-foreground">To keep a copy, choose "Save as PDF" in the print window. Your summary stays in this browser; nothing is uploaded.</p>
      <DossierDocument d={d} trace={trace} editable />
      {createPortal(
        <div id="dossier-print" aria-hidden>
          <DossierDocument d={d} trace={trace} editable={false} />
        </div>,
        document.body,
      )}
    </div>
  )
}
