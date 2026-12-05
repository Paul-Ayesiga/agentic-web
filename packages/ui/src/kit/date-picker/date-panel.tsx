import { CalendarIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { useEffect, useRef, useState, type KeyboardEvent } from "react"

import { Button } from "../../components/button"
import { cn } from "../../lib/utils"
import { CalendarMonth } from "./calendar-month"
import {
  addDays,
  addMonths,
  clamp,
  daysInMonth,
  inRange,
  isoDay,
  isoMonth,
  MONTHS,
  MONTHS_SHORT,
  splitDay,
  splitMonth,
  stepDay,
  stepMonth,
  WEEKDAYS,
  weekday,
} from "./dates"
import { MonthGrid, YearMonthPick } from "./month-views"

/** A quick pick under the calendar: "In 14 days", "End of month". */
export interface DatePreset {
  label: string
  /** The day it means, worked out from today ('YYYY-MM-DD'). */
  value: (today: string) => string
}

/** The leaf of a desk calendar for the chosen day. A phone has no room for it: the field already shows the day. */
function Leaf({ value, monthMode }: { value: string; monthMode: boolean }) {
  const day = splitDay(value)
  const month = splitMonth(value)
  const leaf = monthMode
    ? month && { top: "", big: MONTHS_SHORT[month.m - 1], bottom: String(month.y) }
    : day && { top: WEEKDAYS[weekday(value)], big: String(day.d), bottom: `${MONTHS[day.m - 1]} ${day.y}` }
  return (
    <div aria-hidden className="relative hidden w-32 flex-none flex-col items-center justify-center gap-1 bg-primary px-3 pt-7 pb-5 text-primary-foreground sm:flex">
      <span className="absolute inset-x-0 top-2 flex justify-center gap-6">
        <i className="size-2 rounded-full bg-primary-foreground/40" />
        <i className="size-2 rounded-full bg-primary-foreground/40" />
      </span>
      {leaf ? (
        <>
          <span className="caps opacity-80">{leaf.top}</span>
          <span
            key={value}
            className={cn("font-heading leading-none font-bold tabular animate-in fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none", monthMode ? "text-3xl" : "text-4xl")}
          >
            {leaf.big}
          </span>
          <span className="text-center text-xs font-medium">{leaf.bottom}</span>
        </>
      ) : (
        <>
          <CalendarIcon className="size-8 opacity-75" />
          <span className="mt-1 text-xs opacity-90">{monthMode ? "Pick a month" : "Pick a day"}</span>
        </>
      )}
    </div>
  )
}

/** The popover body of DatePicker: the leaf, the month (or year) with its header, quick picks and the foot. */
export function DatePanel({
  monthMode,
  value,
  cursor,
  onCursor,
  today,
  min,
  max,
  years,
  presets = [],
  required,
  onPick,
  onClear,
  onDone,
}: {
  monthMode: boolean
  value: string
  /** The keyboard cursor: a day, or a month in month mode. The month on show is the cursor's. */
  cursor: string
  onCursor: (next: string) => void
  today: string
  min?: string
  max?: string
  years?: [number, number]
  presets?: DatePreset[]
  required?: boolean
  onPick: (v: string) => void
  onClear: () => void
  onDone: () => void
}) {
  const [view, setView] = useState<"grid" | "pick">("grid")
  const root = useRef<HTMLDivElement>(null)
  const refocus = useRef(false)
  const y = Number(cursor.slice(0, 4))
  const m = Number(cursor.slice(5, 7))

  // After a key moves the cursor (or a view switch), focus follows it: the cell may be a new element in a new month.
  useEffect(() => {
    if (!refocus.current || view !== "grid") return
    refocus.current = false
    root.current?.querySelector<HTMLElement>(monthMode ? `[data-month="${cursor}"]` : `[data-day="${cursor}"]:not([data-outside])`)?.focus()
  }, [cursor, view, monthMode])

  const moveTo = (next: string) => {
    refocus.current = true
    onCursor(clamp(next, min, max))
  }
  const pick = (v: string) => inRange(v, min, max) && onPick(v)

  const onGridKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      return pick(cursor)
    }
    const next = monthMode ? stepMonth(cursor, e.key) : stepDay(cursor, e)
    if (next === null) return
    e.preventDefault()
    moveTo(next)
  }

  // Month navigation keeps the cursor on the same day of the new month, held to the range.
  const shift = (n: number) => onCursor(clamp(monthMode ? isoMonth(y + n, m) : addMonths(cursor, n), min, max))
  const first = isoDay(y, m, 1)
  const prevDisabled = !!min && (monthMode ? `${y - 1}-12` < min : addDays(first, -1) < min)
  const nextDisabled = !!max && (monthMode ? `${y + 1}-01` > max : addMonths(first, 1) > max)
  const caption = monthMode ? String(y) : `${MONTHS[m - 1]} ${y}`

  // The years a bounded field allows ARE its list; only an open end falls back to a wide span.
  const t = Number(today.slice(0, 4))
  const lo = Math.max(years?.[0] ?? (min ? Number(min.slice(0, 4)) : t - 100), min ? Number(min.slice(0, 4)) : -Infinity)
  const hi = Math.min(years?.[1] ?? (max ? Number(max.slice(0, 4)) : t + 30), max ? Number(max.slice(0, 4)) : Infinity)

  const back = (next: string) => {
    refocus.current = true
    onCursor(clamp(next, min, max))
    setView("grid")
  }
  const legalToday = inRange(monthMode ? today.slice(0, 7) : today, min, max) ? (monthMode ? today.slice(0, 7) : today) : null

  return (
    <div ref={root} className="flex">
      <Leaf value={value} monthMode={monthMode} />
      <div className="flex w-72 max-w-full min-w-0 flex-col">
        <div className="flex items-center gap-1 px-2 pt-2 pb-1">
          <Button variant="ghost" size="icon-sm" disabled={prevDisabled} aria-label={monthMode ? "Previous year" : "Previous month"} onClick={() => shift(-1)}>
            <ChevronLeftIcon />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="flex-1"
            aria-expanded={view === "pick"}
            aria-label={`${caption}. ${monthMode ? "Choose the year" : "Choose the month and year"}`}
            onClick={() => {
              refocus.current = true
              setView(view === "pick" ? "grid" : "pick")
            }}
          >
            <span aria-hidden>{caption}</span>
            <ChevronDownIcon className={cn("text-faint-foreground transition-transform motion-reduce:transition-none", view === "pick" && "rotate-180")} />
          </Button>
          <Button variant="ghost" size="icon-sm" disabled={nextDisabled} aria-label={monthMode ? "Next year" : "Next month"} onClick={() => shift(1)}>
            <ChevronRightIcon />
          </Button>
          <span className="sr-only" aria-live="polite">
            {caption}
          </span>
        </div>

        <div className="px-2">
          {view === "pick" ? (
            <YearMonthPick
              monthMode={monthMode}
              year={y}
              month={m}
              span={[lo, Math.max(lo, hi)]}
              min={min}
              max={max}
              onYear={(year) => back(isoMonth(year, m))}
              onMonth={(year, month) => back(isoDay(year, month, Math.min(Number(cursor.slice(8, 10)) || 1, daysInMonth(year, month))))}
            />
          ) : monthMode ? (
            <MonthGrid year={y} cursor={cursor} value={value} today={today} min={min} max={max} onPick={pick} onKeyDown={onGridKey} />
          ) : (
            <CalendarMonth year={y} month={m} focusDay={cursor} from={value} to={value} min={min} max={max} today={today} onPick={pick} onKeyDown={onGridKey} />
          )}
        </div>

        {presets.length > 0 && (
          <div className="flex flex-wrap gap-1.5 px-3 pt-2">
            {presets.map((p) => (
              <Button key={p.label} variant="outline" size="xs" disabled={!inRange(p.value(today), min, max)} onClick={() => pick(p.value(today))}>
                {p.label}
              </Button>
            ))}
          </div>
        )}

        <div className="mt-2 flex items-center gap-1.5 border-t border-border-soft bg-surface-2 px-2 py-2">
          {legalToday && (
            <Button variant="ghost" size="sm" onClick={() => pick(legalToday)}>
              {monthMode ? "This month" : "Today"}
            </Button>
          )}
          <span className="flex-1" />
          {!required && value && (
            <Button variant="ghost" size="sm" onClick={onClear}>
              Clear
            </Button>
          )}
          <Button size="sm" onClick={onDone}>
            Done
          </Button>
        </div>
      </div>
    </div>
  )
}
