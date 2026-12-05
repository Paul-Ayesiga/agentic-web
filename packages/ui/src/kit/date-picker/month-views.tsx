import { useEffect, useRef, useState, type KeyboardEvent } from "react"

import { Button } from "../../components/button"
import { cn } from "../../lib/utils"
import { daysInMonth, formatMonthField, inRange, isoDay, isoMonth, MONTHS, MONTHS_SHORT } from "./dates"

/** Month mode's grid: twelve months of one year, 4 rows of 3, as an ARIA grid with one roving tab stop. */
export function MonthGrid({
  year,
  cursor,
  value,
  today,
  min,
  max,
  onPick,
  onKeyDown,
}: {
  year: number
  cursor: string
  value: string
  today: string
  min?: string
  max?: string
  onPick: (ym: string) => void
  onKeyDown: (e: KeyboardEvent<HTMLTableElement>) => void
}) {
  const rows = Array.from({ length: 4 }, (_, r) => Array.from({ length: 3 }, (_, c) => isoMonth(year, r * 3 + c + 1)))
  return (
    <table role="grid" aria-label={String(year)} className="w-full table-fixed border-collapse" onKeyDown={onKeyDown}>
      <tbody>
        {rows.map((row, r) => (
          <tr key={r}>
            {row.map((ym) => {
              const allowed = inRange(ym, min, max)
              const chosen = ym === value
              return (
                <td
                  key={ym}
                  data-month={ym}
                  tabIndex={ym === cursor ? 0 : -1}
                  aria-label={formatMonthField(ym)}
                  aria-selected={chosen}
                  aria-disabled={!allowed || undefined}
                  aria-current={ym === today.slice(0, 7) ? "date" : undefined}
                  onClick={() => allowed && onPick(ym)}
                  className={cn("group/month p-1 outline-none", allowed ? "cursor-pointer" : "cursor-not-allowed")}
                >
                  <span
                    className={cn(
                      "grid h-11 place-items-center rounded-md text-sm",
                      "group-focus-visible/month:outline-2 group-focus-visible/month:outline-offset-2 group-focus-visible/month:outline-ring",
                      allowed && !chosen && "group-hover/month:bg-muted",
                      ym === today.slice(0, 7) && "font-semibold text-primary ring-1 ring-primary ring-inset",
                      chosen && "bg-primary font-semibold text-primary-foreground ring-0",
                      !allowed && "line-through opacity-30",
                    )}
                  >
                    {MONTHS_SHORT[Number(ym.slice(5, 7)) - 1]}
                  </span>
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Whether any day of a month is inside min/max. */
function monthAllowed(y: number, m: number, min?: string, max?: string) {
  return !(max && isoDay(y, m, 1) > max) && !(min && isoDay(y, m, daysInMonth(y, m)) < min)
}

/**
 * The caption's second view, for far dates (a date of birth): a year list and, for a day field, the twelve months.
 * A month field picks its year here and goes back to its month grid.
 */
export function YearMonthPick({
  monthMode,
  year: initialYear,
  month,
  span: [lo, hi],
  min,
  max,
  onYear,
  onMonth,
}: {
  monthMode: boolean
  year: number
  month: number
  /** First and last year in the list. */
  span: [number, number]
  min?: string
  max?: string
  /** Month mode: a year was chosen. */
  onYear: (y: number) => void
  /** Day mode: a month of `year` was chosen. */
  onMonth: (y: number, m: number) => void
}) {
  const [year, setYear] = useState(Math.min(hi, Math.max(lo, initialYear)))
  const years = useRef<HTMLDivElement>(null)
  const months = useRef<HTMLDivElement>(null)
  const refocus = useRef(true)

  useEffect(() => {
    if (!refocus.current) return
    refocus.current = false
    const el = years.current?.querySelector<HTMLElement>('[tabindex="0"]')
    el?.focus()
    el?.scrollIntoView?.({ block: "nearest" })
  }, [year])

  const moveYear = (y: number) => {
    refocus.current = true
    setYear(y)
  }

  const onYearKey = (e: KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowUp: Math.min(hi, year + 1),
      ArrowDown: Math.max(lo, year - 1),
      PageUp: Math.min(hi, year + 10),
      PageDown: Math.max(lo, year - 10),
      Home: hi,
      End: lo,
    }
    if (!(e.key in moves)) return
    e.preventDefault()
    moveYear(moves[e.key]!)
  }

  const chooseYear = (y: number) => {
    if (monthMode) return onYear(y)
    setYear(y)
    // Then on to the month: the chosen one if allowed, else the first allowed.
    requestAnimationFrame(() => {
      const list = months.current
      ;(list?.querySelector<HTMLElement>('[aria-pressed="true"]:not(:disabled)') ?? list?.querySelector<HTMLElement>("button:not(:disabled)"))?.focus()
    })
  }

  const list = Array.from({ length: hi - lo + 1 }, (_, i) => hi - i)
  return (
    <div className={cn("grid h-60 gap-2 py-1", monthMode ? "grid-cols-1" : "grid-cols-[--spacing(20)_1fr]")}>
      <div
        ref={years}
        role="listbox"
        aria-label="Year"
        onKeyDown={onYearKey}
        className={cn(
          "min-h-0 overflow-y-auto p-0.5",
          monthMode ? "grid grid-cols-4 content-start gap-1" : "flex flex-col gap-0.5 border-r border-border-soft pr-2",
        )}
      >
        {list.map((y) => (
          <Button
            key={y}
            role="option"
            size="sm"
            variant={y === year ? "default" : "ghost"}
            aria-selected={y === year}
            tabIndex={y === year ? 0 : -1}
            className="tabular"
            onClick={() => chooseYear(y)}
          >
            {y}
          </Button>
        ))}
      </div>
      {!monthMode && (
        <div ref={months} role="group" aria-label="Month" className="grid grid-cols-3 content-start gap-1 pt-0.5">
          {MONTHS_SHORT.map((m, i) => (
            <Button
              key={m}
              variant={i + 1 === month && year === initialYear ? "default" : "ghost"}
              aria-pressed={i + 1 === month && year === initialYear}
              aria-label={`${MONTHS[i]} ${year}`}
              disabled={!monthAllowed(year, i + 1, min, max)}
              onClick={() => onMonth(year, i + 1)}
            >
              {m}
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}
