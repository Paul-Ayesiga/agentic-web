import { ArrowUpRightIcon, CircleAlertIcon, CircleCheckIcon, ClipboardCheckIcon, LockIcon, SendIcon, TruckIcon, UsersIcon } from "lucide-react"

import { useIsDark } from "@tradebridge/ui/agent/theme"
import { Button, buttonVariants } from "@tradebridge/ui/components/button"
import { Facts } from "@tradebridge/ui/kit/display/facts"
import { CurrencyPicker, DisplayMoney, useDisplayCurrency } from "@tradebridge/ui/kit/currency"
import { StatusBadge } from "@tradebridge/ui/kit/status-badge"
import { formatDate, formatNumber } from "@tradebridge/ui/lib/format"
import { cn } from "@tradebridge/ui/lib/utils"

import { core } from "@/lib/core"

import { PartnerFrame } from "./PartnerFrame"

type Checked = ReturnType<typeof core.validateBrief>

const ICONS: Record<string, typeof TruckIcon> = { logistics: TruckIcon, buyers: UsersIcon, tradeready: ClipboardCheckIcon }
const possessive = (name: string) => (name.endsWith("s") ? `${name}'` : `${name}'s`)

/**
 * The brief as partners would get it: whether it is ready, exactly what each partner would be sent, and, once a
 * partner's assistant answered for this brief, that partner's own result card. `results` maps a partner tool to its
 * page's link for that result (partners/results.ts).
 */
export function PartnerPanel({ checked, onAsk, results }: { checked: Checked; onAsk: (question: string) => void; results: Partial<Record<string, string>> }) {
  const dark = useIsDark()
  const currency = useDisplayCurrency()
  if (!checked.ok) {
    return (
      <section aria-labelledby="partners-heading" className="flex min-w-0 flex-col gap-4">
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
  const links: Record<string, string> = { logistics: checked.estimateLink, buyers: checked.buyersLink, tradeready: checked.tradereadyLink }
  return (
    <section aria-labelledby="partners-heading" className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="partners-heading" className="font-heading text-xl font-bold">Partner sites</h2>
          <StatusBadge tone="success" icon={CircleCheckIcon}>Brief ready</StatusBadge>
        </div>
        <Facts
          facts={[
            ["Route", `${brief.origin.city} to ${brief.destination.city}, ${brief.destination.country}`],
            ["Coffee", brief.commodityLabel],
            ["Amount", `${formatNumber(brief.quantityKg)} kg (about ${formatNumber(brief.bags)} bags)`],
            ["Leaves", `${brief.shipDate.weekday}, ${formatDate(brief.shipDate.date)}`],
            ["Extra care", brief.handling.length ? brief.handling.map((h) => h.label).join(", ") : "None"],
            ["Value (private)", brief.declaredValue ? <DisplayMoney key="v" minor={brief.declaredValue.minor} currency={brief.declaredValue.currency} /> : "Not given"],
          ]}
        />
        <CurrencyPicker />
        <Button size="lg" onClick={() => onAsk(core.ASK_ALL)}><SendIcon aria-hidden /> Ask all partner sites</Button>
        <p className="text-xs text-muted-foreground">You see each request, and decide, before anything is sent. No co-op name and no value ever go out.</p>
      </div>

      {core.PARTNERS.map((partner) => {
        const Icon = ICONS[partner.id] ?? SendIcon
        const result = results[partner.tool]
        return (
          <div key={partner.id} className="flex flex-col gap-3 border-t pt-5">
            <div className="flex items-start gap-3">
              <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground"><Icon className="size-4" /></span>
              <div className="min-w-0">
                <h3 className="font-semibold">{partner.name}</h3>
                <p className="text-sm text-muted-foreground">{partner.offers}.</p>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <p className="flex items-center gap-2 text-sm font-medium"><LockIcon aria-hidden className="size-4" /> Only this would be sent</p>
              <p className="rounded-lg border-l-2 border-primary bg-muted px-4 py-3 text-sm">{checked.partnerRequests[partner.tool as keyof typeof checked.partnerRequests]}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => onAsk(partner.question)}><Icon aria-hidden /> {partner.ask}</Button>
              <a href={links[partner.id]} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "ghost" }))}>
                Open the site <ArrowUpRightIcon aria-hidden />
              </a>
            </div>
            {result && (
              <div className="flex flex-col gap-2 pt-2">
                <p className="text-sm text-muted-foreground">Shown by {possessive(partner.name)} own page, from exactly what its assistant ran for this brief.</p>
                <PartnerFrame src={`${result}&view=card&theme=${dark ? "dark" : "light"}&currency=${currency}`} title={`${partner.name} result`} partnerId={partner.id} />
              </div>
            )}
          </div>
        )
      })}
    </section>
  )
}
