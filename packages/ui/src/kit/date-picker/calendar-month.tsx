import type { KeyboardEvent } from "react"

import { cn } from "../../lib/utils"
import { formatDayLong, inRange, MONTHS, monthGrid, WEEKDAYS, WEEKDAYS_SHORT } from "./dates"

/**
 * One month of days, Monday first, as an ARIA grid: the drawing DatePicker and DateRangePicker share. It owns no
 * state: the picker decides where the keyboard cursor is (`focusDay`), what is chosen (`from`/`to`) and what a key
 * does. Six rows always, so the panel never changes height from month to month.
 */
export function CalendarMonth({
  year,
  month,
  focusDay,
  from = "",
  to = "",
  preview = "",
  min,
  max,
  today,
  showOutside = true,
  onPick,
  onHover,
  onKeyDown,
}: {
  year: number
  /** 1–12 */
  month: number
  /** The day holding the roving tab stop (and the keyboard cursor). */
  focusDay: string
  /** The chosen day, or the first day of a range. */
  from?: string
  /** The last day of a range; the same as `from` for a single day. */
  to?: string
  /** While a range is half picked: the day under the pointer or cursor. */
  preview?: string
  min?: string
  max?: string
  today: string
  /** Days of the neighbouring months. Hidden when two months sit side by side. */
  showOutside?: boolean
  onPick: (day: string) => void
  onHover?: (day: string) => void
  onKeyDown?: (e: KeyboardEvent<HTMLTableElement>) => void
}) {
  const days = monthGrid(year, month)
  const weeks = Array.from({ length: 6 }, (_, w) => days.slice(w * 7, w * 7 + 7))
  const key = `${year}-${String(month).padStart(2, "0")}`
  const end = to || preview
  const band = from && end ? (from <= end ? [from, end] : [end, from]) : null

  return (
    <table role="grid" aria-label={`${MONTHS[month - 1]} ${year}`} className="w-full table-fixed border-collapse" onKeyDown={onKeyDown}>
      <thead>
        <tr>
          {WEEKDAYS_SHORT.map((d, i) => (
            <th key={d} scope="col" aria-label={WEEKDAYS[i]} className="caps h-7 p-0 text-center font-normal text-faint-foreground">
              {d}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week, w) => (
          <tr key={w}>
            {week.map((day) => {
              const outside = !day.startsWith(key)
              // A blank keeps a day's height, so a month with five weeks holds the shape of the one beside it.
              if (outside && !showOutside) return <td key={day} role="presentation" className="h-9 p-0" />
              const allowed = inRange(day, min, max)
              const chosen = day === from || (!!to && day === to)
              const inBand = !!band && day > band[0] && day < band[1]
              const bandEdge = !!band && band[0] !== band[1] && (day === band[0] ? "start" : day === band[1] ? "end" : null)
              const previewEnd = !to && !!preview && day === preview && day !== from
              return (
                <td
                  key={day}
                  data-day={day}
                  data-outside={outside || undefined}
                  tabIndex={day === focusDay && !outside ? 0 : -1}
                  aria-label={formatDayLong(day)}
                  aria-selected={chosen || inBand}
                  aria-disabled={!allowed || undefined}
                  aria-current={day === today ? "date" : undefined}
                  onClick={() => allowed && onPick(day)}
                  onMouseEnter={() => allowed && onHover?.(day)}
                  className={cn(
                    "group/day p-0 py-0.5 text-center outline-none",
                    allowed ? "cursor-pointer" : "cursor-not-allowed",
                    // The band runs edge to edge, so the eye reads one stretch rather than a row of separate days.
                    inBand && "bg-secondary",
                    bandEdge === "start" && "bg-linear-to-r from-transparent from-50% to-secondary to-50%",
                    bandEdge === "end" && "bg-linear-to-l from-transparent from-50% to-secondary to-50%",
                  )}
                >
                  <span
                    className={cn(
                      "mx-auto grid size-8 place-items-center rounded-md text-sm tabular transition-colors motion-reduce:transition-none",
                      "group-focus-visible/day:outline-2 group-focus-visible/day:outline-offset-2 group-focus-visible/day:outline-ring",
                      allowed && !chosen && "group-hover/day:bg-muted",
                      outside && "opacity-40",
                      day === today && "font-semibold text-primary ring-1 ring-primary ring-inset",
                      previewEnd && "font-semibold text-primary ring-2 ring-primary ring-inset",
                      chosen && "bg-primary font-semibold text-primary-foreground ring-0",
                      !allowed && "line-through opacity-30",
                    )}
                  >
                    {Number(day.slice(8))}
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
