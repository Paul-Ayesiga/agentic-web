import { ArrowUpRightIcon, CircleAlertIcon, CircleCheckIcon, LockIcon, TruckIcon } from "lucide-react"

import { Button, buttonVariants } from "@tradebridge/ui/components/button"
import { Facts } from "@tradebridge/ui/kit/display/facts"
import { Money } from "@tradebridge/ui/kit/display/money"
import { StatusBadge } from "@tradebridge/ui/kit/status-badge"
import { formatDate, formatNumber } from "@tradebridge/ui/lib/format"
import { cn } from "@tradebridge/ui/lib/utils"

import { core } from "@/lib/core"

import { PartnerEstimate } from "./PartnerEstimate"

type Checked = ReturnType<typeof core.validateBrief>

/**
 * The brief as partners would get it: whether it is ready, exactly what each partner would be sent, and, once a
 * partner's assistant answered for this brief, that partner's own result. `estimate` is the arguments of the
 * partner's last successful estimate for this brief, from the runtime's trace.
 */
export function PartnerPanel({ checked, onAsk, estimate }: { checked: Checked; onAsk: () => void; estimate?: Record<string, unknown> }) {
  if (!checked.ok) {
    return (
      <section aria-labelledby="partners-heading" className="flex min-w-0 flex-col gap-4 rounded-xl border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="partners-heading" className="font-heading text-xl font-bold">Ready for partner sites?</h2>
          <StatusBadge tone="warning" icon={CircleAlertIcon}>Not yet</StatusBadge>
        </div>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
          {checked.issues.map((i) => <li key={i.field}>{i.reason}</li>)}
        </ul>
        <p className="text-sm text-muted-foreground">Nothing goes to a partner until the brief is complete.</p>
      </section>
    )
  }
  const { brief } = checked
  return (
    <section aria-labelledby="partners-heading" className="flex min-w-0 flex-col gap-6 rounded-xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="partners-heading" className="font-heading text-xl font-bold">Ready for partner sites</h2>
        <StatusBadge tone="success" icon={CircleCheckIcon}>Brief complete</StatusBadge>
      </div>

      <Facts
        facts={[
          ["Route", `${brief.origin.city} to ${brief.destination.city}, ${brief.destination.country}`],
          ["Coffee", brief.commodityLabel],
          ["Amount", `${formatNumber(brief.quantityKg)} kg (about ${formatNumber(brief.bags)} bags)`],
          ["Leaves", `${brief.shipDate.weekday}, ${formatDate(brief.shipDate.date)}`],
          ["Extra care", brief.handling.length ? brief.handling.map((h) => h.label).join(", ") : "None"],
          ["Value (private)", brief.declaredValue ? <Money key="v" minor={brief.declaredValue.minor} currency={brief.declaredValue.currency} /> : "Not given"],
        ]}
      />

      {core.PARTNERS.map((partner) => (
        <div key={partner.id} className="flex flex-col gap-3 border-t pt-5">
          <div>
            <h3 className="font-semibold">{partner.name}</h3>
            <p className="text-sm text-muted-foreground">{partner.offers}.</p>
          </div>
          <div className="flex flex-col gap-2">
            <p className="flex items-center gap-2 text-sm font-medium"><LockIcon aria-hidden className="size-4" /> Only this would be sent</p>
            <p className="rounded-lg border-l-2 border-primary bg-muted px-4 py-3 text-sm">{checked.partnerRequests[partner.tool as keyof typeof checked.partnerRequests]}</p>
            <p className="text-xs text-muted-foreground">No co-op name and no value. You see it again, and decide, before anything is sent.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row lg:flex-col xl:flex-row">
            <Button size="lg" onClick={onAsk}><TruckIcon aria-hidden /> Get delivery prices</Button>
            <a href={checked.estimateLink} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
              Open in {partner.name} <ArrowUpRightIcon aria-hidden />
            </a>
          </div>
          {estimate && (
            <div className="flex flex-col gap-2 pt-2">
              <p className="text-sm text-muted-foreground">Shown by {partner.name.endsWith("s") ? `${partner.name}'` : `${partner.name}'s`} own page, from exactly what its assistant estimated for this brief.</p>
              <PartnerEstimate args={estimate} />
            </div>
          )}
        </div>
      ))}
    </section>
  )
}
