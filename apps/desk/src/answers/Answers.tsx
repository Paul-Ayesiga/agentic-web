import { ArrowRightIcon, ClipboardCheckIcon, LockIcon, MailIcon, PencilIcon, SendIcon, TruckIcon, UsersIcon, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

import { useIsDark } from "@tradebridge/ui/agent/theme"
import { Button } from "@tradebridge/ui/components/button"
import { DisplayMoney, useDisplayCurrency } from "@tradebridge/ui/kit/currency"
import { formatDate, formatNumber } from "@tradebridge/ui/lib/format"
import { cn } from "@tradebridge/ui/lib/utils"

import { careWords } from "@/brief/BriefForm"
import { useDossier } from "@/dossier/Dossier"
import { core } from "@/lib/core"
import { PartnerFrame } from "@/partners/PartnerFrame"

type Checked = Extract<ReturnType<typeof core.validateBrief>, { ok: true }>
export type PartnerId = "logistics" | "buyers" | "tradeready"

const PARTS: { id: PartnerId; title: string; icon: LucideIcon; what: string }[] = [
  { id: "logistics", title: "Transport", icon: TruckIcon, what: "how much it costs to send, and when it arrives" },
  { id: "buyers", title: "Possible buyers", icon: UsersIcon, what: "who might buy it" },
  { id: "tradeready", title: "Papers you need", icon: ClipboardCheckIcon, what: "the documents for this trip" },
]
const partnerOf = (id: PartnerId) => core.PARTNERS.find((p) => p.id === id)!

/** The shipment in one line, as people say it. */
export function shipmentLine(brief: Checked["brief"]) {
  const care = brief.handling.length ? `, ${brief.handling.map((h) => careWords(h.id, h.label)).join(", ")}` : ""
  return `${formatNumber(brief.quantityKg)} kg (${formatNumber(brief.bags)} bags) of ${brief.commodityLabel.toLowerCase()}, ${brief.origin.city} to ${brief.destination.city}, leaving ${brief.shipDate.weekday} ${formatDate(brief.shipDate.date)}${care}`
}

/** Before anything is sent: who would be asked, and the only thing they would get. The button is the visitor's yes. */
function AskCard({ missing, onAsk }: { missing: PartnerId[]; onAsk: () => void }) {
  const all = missing.length === PARTS.length
  return (
    <section aria-labelledby="ask-heading" className="flex flex-col gap-5 rounded-2xl border bg-card p-5 sm:p-7">
      <div className="flex flex-col gap-1">
        <h2 id="ask-heading" className="font-heading text-xl font-bold">{all ? "Ask three partner sites" : "Ask the other sites"}</h2>
        <p className="text-sm text-muted-foreground">Each one answers from its own website. Nothing is booked or paid.</p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-3">
        {PARTS.filter((p) => missing.includes(p.id)).map(({ id, icon: Icon, what }) => (
          <li key={id} className="flex items-start gap-3 rounded-xl bg-muted p-3">
            <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
            <span className="text-sm"><span className="font-medium">{partnerOf(id).name}</span><br /><span className="text-muted-foreground">tells you {what}</span></span>
          </li>
        ))}
      </ul>
      <div className="flex items-start gap-3 rounded-xl border-l-4 border-primary bg-surface-2 p-4 text-sm">
        <LockIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
        <p>They get only the details of your coffee shown above. <span className="font-medium">Never your name, and never what the coffee is worth.</span></p>
      </div>
      <Button size="lg" className="self-start" onClick={onAsk}><SendIcon aria-hidden /> {all ? "Ask them" : `Ask ${missing.length === 1 ? partnerOf(missing[0]).name : "them"}`}</Button>
    </section>
  )
}

/** The short answer of one part, in one or two lines, from the partner's own result as the Desk received it. */
function Headline({ id, icon: Icon, title, children }: { id: PartnerId; icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <a href={`#answer-${id}`} className="flex min-w-0 flex-col gap-2 rounded-2xl border bg-card p-4 transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
      <span className="flex items-center gap-2 text-sm text-muted-foreground"><Icon aria-hidden className="size-4" /> {title}</span>
      <span className="min-w-0">{children}</span>
    </a>
  )
}

const waiting = <span className="text-sm text-muted-foreground">Waiting for the answer…</span>

function Headlines() {
  const d = useDossier()
  if (!d.ready) return null
  const { logistics, buyers, readiness } = d.sections
  const cheapest = logistics.state === "ready" ? [...logistics.options].sort((a, b) => a.totalMinor - b.totalMinor)[0] : null
  const strong = buyers.state === "ready" ? buyers.matches.filter((m) => m.fit === "strong").length : 0
  const toCheck = readiness.state === "ready" ? readiness.items.filter((i) => i.status === "unknown" || i.status === "source_check_needed").length : 0
  const needed = readiness.state === "ready" ? readiness.items.filter((i) => i.status !== "not_applicable").length : 0
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Headline id="logistics" icon={TruckIcon} title="Cheapest transport">
        {cheapest && logistics.state === "ready" ? (
          <>
            <DisplayMoney minor={cheapest.totalMinor} currency={logistics.currency} className="text-xl font-bold" align="start" />
            <span className="block text-sm text-muted-foreground">{cheapest.name}, {cheapest.transitDays.min} to {cheapest.transitDays.max} days</span>
          </>
        ) : waiting}
      </Headline>
      <Headline id="buyers" icon={UsersIcon} title="Possible buyers">
        {buyers.state === "ready" ? (
          <>
            <span className="text-xl font-bold">{buyers.matches.length} sample {buyers.matches.length === 1 ? "buyer" : "buyers"}</span>
            <span className="block text-sm text-muted-foreground">{strong ? `${strong} strong ${strong === 1 ? "fit" : "fits"}` : "No strong fit"} · made up for the demo</span>
          </>
        ) : waiting}
      </Headline>
      <Headline id="tradeready" icon={ClipboardCheckIcon} title="Papers">
        {readiness.state === "ready" ? (
          <>
            <span className="text-xl font-bold">{needed} on the list</span>
            <span className={cn("block text-sm", toCheck ? "font-medium text-warning-foreground" : "text-muted-foreground")}>{toCheck ? `${toCheck} to check with the authorities first` : "Guidance only"}</span>
          </>
        ) : waiting}
      </Headline>
    </div>
  )
}

/** The visitor picks a matched buyer to draft a message to. A buyer abroad also brings its country's papers. */
function DraftButtons({ onDraft }: { onDraft: (buyerId: string, sellingTo: string | null) => void }) {
  const d = useDossier()
  if (!d.ready || d.sections.buyers.state !== "ready" || !d.sections.buyers.matches.length) return null
  const { rfq } = d.sections
  const drafted = rfq.state === "not_drafted" ? null : rfq.buyerId
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">{drafted ? "Write to a different buyer instead?" : "Draft a message to one of them:"}</p>
      <div className="flex flex-wrap gap-2">
        {d.sections.buyers.matches.map((m) => {
          const country = m.basedIn?.split(", ").at(-1) ?? null
          return (
            <Button key={m.buyerId} variant={m.buyerId === drafted ? "default" : "outline"} size="sm" aria-pressed={m.buyerId === drafted} onClick={() => onDraft(m.buyerId, country === "Kenya" ? null : country)}>
              <MailIcon aria-hidden /> <span>{m.label}{country && <span className="font-normal opacity-80">, {country}</span>}</span>
            </Button>
          )
        })}
      </div>
    </div>
  )
}

/**
 * Step 2: the shipment, the visitor's yes to ask the partner sites, then each one's answer. The answers are the
 * partners' own pages (?view=card), worked out there from the shipment; this page never computes them.
 */
export function Answers({ checked, links, onAsk, onDraft, onEdit, onNext }: {
  checked: Checked
  /** Each partner's page for this shipment, once the visitor asked it (here or through the assistant). */
  links: Partial<Record<PartnerId, string>>
  onAsk: () => void
  onDraft: (buyerId: string, sellingTo: string | null) => void
  onEdit: () => void
  onNext: () => void
}) {
  const dark = useIsDark()
  const currency = useDisplayCurrency()
  const missing = PARTS.map((p) => p.id).filter((id) => !links[id])
  const asked = missing.length < PARTS.length
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-muted px-4 py-3 text-sm">
        <p className="min-w-0 flex-1"><span className="font-medium">Your coffee:</span> {shipmentLine(checked.brief)}.</p>
        <Button variant="ghost" size="sm" onClick={onEdit}><PencilIcon aria-hidden /> Change</Button>
      </div>

      {asked && <Headlines />}
      {missing.length > 0 && <AskCard missing={missing} onAsk={onAsk} />}

      {PARTS.map(({ id, title, icon: Icon }) => {
        const link = links[id]
        if (!link) return null
        const partner = partnerOf(id)
        return (
          <section key={id} id={`answer-${id}`} aria-labelledby={`answer-${id}-heading`} className="flex scroll-mt-24 flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <h2 id={`answer-${id}-heading`} className="flex items-center gap-2 font-heading text-xl font-bold"><Icon aria-hidden className="size-5 text-primary" /> {title}</h2>
              <p className="text-xs text-muted-foreground">Answer from {partner.name}</p>
            </div>
            <PartnerFrame src={`${link}&view=card&theme=${dark ? "dark" : "light"}&currency=${currency}`} title={`${title}, from ${partner.name}`} partnerId={id} />
            {id === "buyers" && <DraftButtons onDraft={onDraft} />}
          </section>
        )
      })}

      {asked && (
        <div className="flex justify-end border-t pt-6">
          <Button size="lg" onClick={onNext}>See your summary <ArrowRightIcon aria-hidden /></Button>
        </div>
      )}
    </div>
  )
}
