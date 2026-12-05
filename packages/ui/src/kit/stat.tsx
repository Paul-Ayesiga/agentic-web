import { ArrowDownRightIcon, ArrowUpRightIcon, MinusIcon, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

import { Skeleton } from "../components/skeleton"
import { formatPercent } from "../lib/format"
import { cn } from "../lib/utils"

/** Key figures in a row: one column on a phone, two on a tablet, up to four on a desktop. */
export function StatGrid({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4", className)}>{children}</div>
}

/** One key figure: what it is, the number, and how it moved. Format the value before passing it in. */
export function Stat({
  label,
  value,
  icon: Icon,
  delta,
  hint,
  trend,
  loading = false,
}: {
  label: string
  value: ReactNode
  icon?: LucideIcon
  delta?: { ratio: number; goodWhen?: "up" | "down"; label?: string }
  /** A short line under the figure, such as "vs last 30 days". */
  hint?: ReactNode
  trend?: number[]
  loading?: boolean
}) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border bg-card px-4 py-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        {Icon && <Icon aria-hidden className="size-4" />}
        <span className="truncate">{label}</span>
      </div>
      {loading ? (
        <Skeleton className="my-1 h-7 w-24" />
      ) : (
        <div className="flex items-end justify-between gap-3">
          <span className="font-heading text-2xl font-bold tracking-tight tabular">{value}</span>
          {trend && trend.length > 1 && <Sparkline values={trend} className="mb-1 h-8 w-24" />}
        </div>
      )}
      {(delta || hint) && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {delta && !loading && <Delta {...delta} />}
          {hint}
        </div>
      )}
    </div>
  )
}

/** A change as a signed percentage, coloured by whether it is good, with an arrow so it reads without colour. */
export function Delta({ ratio, goodWhen = "up", label }: { ratio: number; goodWhen?: "up" | "down"; label?: string }) {
  const flat = Math.abs(ratio) < 0.0005
  const up = ratio > 0
  const good = flat ? undefined : up === (goodWhen === "up")
  const Icon = flat ? MinusIcon : up ? ArrowUpRightIcon : ArrowDownRightIcon
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 font-medium tabular",
        good === true && "text-success-foreground",
        good === false && "text-destructive-foreground",
      )}
    >
      <Icon aria-hidden className="size-3.5" />
      <span className="sr-only">{flat ? "No change" : up ? "Up" : "Down"}</span>
      {formatPercent(Math.abs(ratio))}
      {label && <span className="font-normal text-muted-foreground">{label}</span>}
    </span>
  )
}

/** A trend line without axes, for a stat or a table cell. Decorative: the figure beside it carries the value. */
export function Sparkline({
  values,
  className,
  color = "var(--chart-1)",
}: {
  values: number[]
  className?: string
  color?: string
}) {
  const min = Math.min(...values)
  const span = Math.max(...values) - min || 1
  const points = values.map((value, i) => `${(i / (values.length - 1)) * 100},${30 - ((value - min) / span) * 28 - 1}`)
  return (
    <svg aria-hidden viewBox="0 0 100 30" preserveAspectRatio="none" className={cn("overflow-visible", className)}>
      <polyline
        points={points.join(" ")}
        fill="none"
        stroke={color}
        strokeWidth={1.75}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
