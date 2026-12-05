import { ArrowUpRightIcon, CircleCheckIcon, ClockIcon, LockIcon, MapPinIcon, PackageIcon, TruckIcon } from "lucide-react"

import { buttonVariants } from "@tradebridge/ui/components/button"
import { Button } from "@tradebridge/ui/components/button"
import { Facts } from "@tradebridge/ui/kit/display/facts"
import { Money } from "@tradebridge/ui/kit/display/money"
import { StatusBadge } from "@tradebridge/ui/kit/status-badge"
import { formatDate, formatNumber } from "@tradebridge/ui/lib/format"
import { cn } from "@tradebridge/ui/lib/utils"

import { core } from "@/lib/core"

import { PartnerEstimate } from "./PartnerEstimate"

export type Order = ReturnType<typeof core.listOrders>["orders"][number]

const leaves = (o: Order) => `${o.shipDate.weekday.slice(0, 3)} ${formatDate(o.shipDate.date)}`

/** The co-op's orders as one list: pick one to see it and get its delivery prices. */
export function OrderList({ orders, selected, onSelect, priced = [] }: { orders: Order[]; selected: string; onSelect: (id: string) => void; priced?: string[] }) {
  return (
    <ul aria-label="Orders" className="flex min-w-0 flex-col divide-y overflow-hidden rounded-xl border bg-card">
      {orders.map((o) => {
        const active = o.id === selected
        return (
          <li key={o.id}>
            <button type="button" aria-pressed={active} onClick={() => onSelect(o.id)}
              className={cn("flex w-full min-w-0 items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none sm:px-5",
                active && "bg-secondary hover:bg-secondary")}>
              <span aria-hidden className={cn("mt-1 size-2.5 shrink-0 rounded-full", active ? "bg-primary" : "bg-border")} />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="font-semibold">{o.buyer.replace(" (fictional)", "")}</span>
                  <Money minor={o.valueMinor} currency={o.currency} className="text-sm font-semibold" />
                </span>
                <span className="text-sm text-muted-foreground">
                  <span className="font-mono">{o.id}</span> · {formatNumber(o.bags)} bags of {o.commodityLabel.toLowerCase()} · {o.destination.city}
                </span>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  Leaves {leaves(o)}
                  {priced.includes(o.id) && (
                    <span className="inline-flex items-center gap-1 font-medium text-success-foreground"><CircleCheckIcon aria-hidden className="size-3.5" /> Delivery priced</span>
                  )}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** One order: what it is, exactly what would be sent to the partner, and the two ways to price its delivery. */
/**
 * `estimate` is the arguments of the partner's last successful estimate for this order, from the runtime's trace:
 * the partner's own page then shows its card.
 */
export function OrderDetail({ order, onAsk, estimate }: { order: Order; onAsk: () => void; estimate?: Record<string, unknown> }) {
  return (
    <section aria-labelledby="order-heading" className="flex min-w-0 flex-col gap-6 rounded-xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-sm text-muted-foreground">{order.id}</p>
          <h2 id="order-heading" className="font-heading text-2xl font-bold">{order.buyer.replace(" (fictional)", "")}</h2>
          <p className="text-sm text-muted-foreground">Fictional buyer in {order.destination.city}, {order.destination.country}</p>
        </div>
        {estimate
          ? <StatusBadge tone="success" icon={CircleCheckIcon}>Delivery priced</StatusBadge>
          : <StatusBadge tone="warning" icon={ClockIcon}>{order.status}</StatusBadge>}
      </div>

      <Facts
        facts={[
          ["Coffee", order.commodityLabel],
          ["Amount", `${formatNumber(order.bags)} bags (${formatNumber(order.weightKg)} kg)`],
          ["Goes to", `${order.destination.city}, ${order.destination.country}`],
          ["Must leave", `${order.shipDate.weekday}, ${formatDate(order.shipDate.date)}`],
          ["Extra care", order.handling.length ? order.handling.map((h: { label: string }) => h.label).join(", ") : "None"],
          ["Order value", <Money key="v" minor={order.valueMinor} currency={order.currency} />],
        ]}
      />

      <div className="flex flex-col gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold"><LockIcon aria-hidden className="size-4" /> Only this would go to TradeBridge Logistics</p>
        <p className="rounded-lg border-l-2 border-primary bg-muted px-4 py-3 text-sm">{order.partnerRequest}</p>
        <p className="text-xs text-muted-foreground">No buyer name, no price and no order number. You see it again, and decide, before anything is sent.</p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button size="lg" className="w-full sm:w-auto" onClick={onAsk}>
          <TruckIcon aria-hidden /> Get delivery prices
        </Button>
        <a href={order.estimateLink} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full sm:w-auto")}>
          Open in TradeBridge Logistics <ArrowUpRightIcon aria-hidden />
        </a>
      </div>
      <p className="-mt-3 flex items-center gap-2 text-xs text-muted-foreground">
        <MapPinIcon aria-hidden className="size-3.5" /> Leaves from Kampala. <PackageIcon aria-hidden className="size-3.5" /> 1 bag is 60 kg.
      </p>

      {estimate && (
        <div className="flex flex-col gap-3 border-t pt-6">
          <div>
            <h3 className="font-heading text-lg font-bold">Delivery prices from {core.LOGISTICS.name}</h3>
            <p className="text-sm text-muted-foreground">Shown by {core.LOGISTICS.name}' own page, from exactly what its assistant estimated.</p>
          </div>
          <PartnerEstimate args={estimate} />
        </div>
      )}
    </section>
  )
}
