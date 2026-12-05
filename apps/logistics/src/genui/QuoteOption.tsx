import { ChevronDownIcon, PlaneIcon, TruckIcon, WalletIcon, ZapIcon } from "lucide-react"

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@tradebridge/ui/components/collapsible"
import { Facts } from "@tradebridge/ui/kit/display/facts"
import { DisplayMoney } from "@tradebridge/ui/kit/currency"
import { StatusBadge } from "@tradebridge/ui/kit/status-badge"
import { formatDate } from "@tradebridge/ui/lib/format"
import { cn } from "@tradebridge/ui/lib/utils"

import type { ShipmentQuote } from "./schemas"

type Option = ShipmentQuote["options"][number]

/** One way to send the shipment: what it is in plain words, its illustrative price, and when it arrives. */
export function QuoteOption({ option, currency, cheapest, fastest }: { option: Option; currency: string; cheapest: boolean; fastest: boolean }) {
  const Icon = option.mode === "air" ? PlaneIcon : TruckIcon
  const { earliest, latest } = option.estimatedArrival
  return (
    <li className={cn("flex min-w-0 flex-col gap-4 rounded-xl border bg-card p-5", cheapest && "border-primary/40")}>
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground" aria-hidden>
            <Icon className="size-5" />
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-base font-semibold">{option.name}</p>
            <p className="text-sm text-muted-foreground">{option.summary}</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {cheapest && <StatusBadge tone="success" icon={WalletIcon}>Cheapest</StatusBadge>}
              {fastest && <StatusBadge tone="info" icon={ZapIcon}>Fastest</StatusBadge>}
            </div>
          </div>
        </div>
        <DisplayMoney minor={option.totalMinor} currency={currency} className="font-heading text-2xl font-bold sm:shrink-0" />
      </div>
      <Facts
        facts={[
          ["Travel time", `${option.transitDays.min} to ${option.transitDays.max} days`],
          ["Arrives", `${formatDate(earliest.date)} to ${formatDate(latest.date)}`],
          ["Route", `via ${option.via}`],
        ]}
      />
      <Collapsible>
        <CollapsibleTrigger className="group flex min-h-8 items-center gap-1 rounded-md text-sm font-medium text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
          See how the price is made
          <ChevronDownIcon aria-hidden className="size-4 transition-transform group-data-[panel-open]:rotate-180" />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 rounded-lg bg-muted p-4 text-sm">
            {option.breakdown.map((line) => (
              <div key={line.label} className="contents">
                <dt className="text-muted-foreground">{line.label}</dt>
                <dd className="text-right tabular"><DisplayMoney minor={line.amountMinor} currency={currency} /></dd>
              </div>
            ))}
          </dl>
        </CollapsibleContent>
      </Collapsible>
    </li>
  )
}
