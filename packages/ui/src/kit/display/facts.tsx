import type { ReactNode } from "react"

import { HoverCard, HoverCardContent, HoverCardTrigger } from "../../components/hover-card"
import { cn } from "../../lib/utils"

/** One line of facts: what it is, and its value. A line without a value is left out. */
export type Fact = [label: string, value: ReactNode | null | undefined | false]

const present = (facts: Fact[]) =>
  facts.filter(([, value]) => value !== null && value !== undefined && value !== false && value !== "")

/** Key/value facts about a record as a description list: stacked on phones, label beside value from `sm`. */
export function Facts({ facts, className }: { facts: Fact[]; className?: string }) {
  return (
    <dl
      className={cn(
        "grid min-w-0 grid-cols-1 gap-x-4 gap-y-3 text-sm sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)] sm:gap-y-2",
        className,
      )}
    >
      {present(facts).map(([label, value]) => (
        <div key={label} className="flex min-w-0 flex-col gap-0.5 sm:contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 break-words">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * What an entry in a list leaves unsaid, on a card that opens when the pointer rests on it or it takes keyboard
 * focus (emart HoverFacts): a title, the facts in two columns, and a foot for where to go next. The card stays inside
 * the window: it flips to the roomier side, and past that its facts scroll while the title and foot stay put.
 */
export function HoverFacts({
  title,
  eyebrow,
  facts,
  footer,
  side = "bottom",
  align = "start",
  className,
  children,
}: {
  title: ReactNode
  eyebrow?: ReactNode
  facts: Fact[]
  footer?: ReactNode
  side?: "top" | "bottom" | "left" | "right"
  align?: "start" | "center" | "end"
  /** Classes for the line the card hangs from. */
  className?: string
  children: ReactNode
}) {
  const shown = present(facts)
  return (
    <HoverCard>
      <HoverCardTrigger
        delay={160}
        closeDelay={80}
        render={
          <span
            tabIndex={0}
            className={cn(
              "cursor-help rounded-md decoration-muted-foreground decoration-dotted underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50",
              className,
            )}
          />
        }
      >
        {children}
      </HoverCardTrigger>
      <HoverCardContent
        side={side}
        align={align}
        className="flex max-h-[min(26rem,var(--available-height))] w-80 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl p-0"
      >
        <div className="shrink-0 border-b px-4 pt-3 pb-2">
          {eyebrow && <div className="caps text-muted-foreground">{eyebrow}</div>}
          <div className="text-sm font-semibold">{title}</div>
        </div>
        {shown.length > 0 && (
          <dl className="grid min-h-0 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 overflow-y-auto overscroll-contain px-4 py-3 text-xs">
            {shown.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="min-w-0 break-words">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {footer && <div className="shrink-0 border-t bg-surface-2 px-4 py-2 text-xs text-muted-foreground">{footer}</div>}
      </HoverCardContent>
    </HoverCard>
  )
}
