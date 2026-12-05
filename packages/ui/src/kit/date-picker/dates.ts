/**
 * Calendar arithmetic for DatePicker and DateRangePicker. Days are 'YYYY-MM-DD' strings and all arithmetic is in UTC, so the reader's time zone never shifts a day.
 *
 * Everything works on the strings the fields bind: a day 'YYYY-MM-DD', a month 'YYYY-MM', '' when empty. A day is a
 * calendar day, not an instant, so the arithmetic runs through Date.UTC and no time zone can move it by one. ISO days
 * compare correctly as strings (`a < b` is "earlier than"), which the pickers rely on.
 */

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]
export const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3))
/** Monday first: a working week reads Mon–Fri left to right. */
export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
export const WEEKDAYS_SHORT = WEEKDAYS.map((d) => d.slice(0, 2))

const pad2 = (n: number) => String(n).padStart(2, "0")

export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

export const isoDay = (y: number, m: number, d: number) => `${String(y).padStart(4, "0")}-${pad2(m)}-${pad2(d)}`
export const isoMonth = (y: number, m: number) => `${String(y).padStart(4, "0")}-${pad2(m)}`

/** The parts of a real day, or null: '2026-02-30' is not a day. */
export function splitDay(v: string | null | undefined): { y: number; m: number; d: number } | null {
  const hit = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v ?? "")
  if (!hit) return null
  const [y, m, d] = [Number(hit[1]), Number(hit[2]), Number(hit[3])]
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m) ? { y, m, d } : null
}

export function splitMonth(v: string | null | undefined): { y: number; m: number } | null {
  const hit = /^(\d{4})-(\d{2})$/.exec(v ?? "")
  if (!hit) return null
  const [y, m] = [Number(hit[1]), Number(hit[2])]
  return m >= 1 && m <= 12 ? { y, m } : null
}

function fromUtc(t: number): string {
  const dt = new Date(t)
  return isoDay(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate())
}

export function addDays(iso: string, n: number): string {
  const p = splitDay(iso)
  return p ? fromUtc(Date.UTC(p.y, p.m - 1, p.d + n)) : iso
}

/** 31 Jan + 1 month is 28/29 Feb, not 3 March: the day is held to the month. */
export function addMonths(iso: string, n: number): string {
  const p = splitDay(iso)
  if (!p) return iso
  const first = new Date(Date.UTC(p.y, p.m - 1 + n, 1))
  const [y, m] = [first.getUTCFullYear(), first.getUTCMonth() + 1]
  return isoDay(y, m, Math.min(p.d, daysInMonth(y, m)))
}

/** 0 = Monday … 6 = Sunday. */
export function weekday(iso: string): number {
  const p = splitDay(iso)
  return p ? (new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay() + 6) % 7 : 0
}

export const startOfWeek = (iso: string) => addDays(iso, -weekday(iso))
export const endOfWeek = (iso: string) => addDays(iso, 6 - weekday(iso))
export const startOfMonth = (iso: string) => `${iso.slice(0, 7)}-01`
export function endOfMonth(iso: string): string {
  const p = splitDay(iso)
  return p ? isoDay(p.y, p.m, daysInMonth(p.y, p.m)) : iso
}

/** Six weeks from the Monday on or before the 1st: always 42 days, so the panel never changes height. */
export function monthGrid(y: number, m: number): string[] {
  const start = startOfWeek(isoDay(y, m, 1))
  return Array.from({ length: 42 }, (_, i) => addDays(start, i))
}

/**
 * Where a key moves the cursor in a month grid, or null when the key is not a movement (the APG date picker): arrows
 * by a day and a week, Home/End to the ends of the week, PageUp/PageDown by a month, by a year with Shift.
 */
export function stepDay(day: string, e: { key: string; shiftKey?: boolean }): string | null {
  switch (e.key) {
    case "ArrowLeft": return addDays(day, -1)
    case "ArrowRight": return addDays(day, 1)
    case "ArrowUp": return addDays(day, -7)
    case "ArrowDown": return addDays(day, 7)
    case "Home": return startOfWeek(day)
    case "End": return endOfWeek(day)
    case "PageUp": return addMonths(day, e.shiftKey ? -12 : -1)
    case "PageDown": return addMonths(day, e.shiftKey ? 12 : 1)
  }
  return null
}

/** Month mode: a 4×3 grid of months, so Up/Down move by three and PageUp/PageDown by a year. */
export function stepMonth(ym: string, key: string): string | null {
  const [y, m] = [Number(ym.slice(0, 4)), Number(ym.slice(5, 7))]
  const by = (n: number) => {
    const t = y * 12 + (m - 1) + n
    return isoMonth(Math.floor(t / 12), (t % 12) + 1)
  }
  const moves: Record<string, () => string> = {
    ArrowLeft: () => by(-1), ArrowRight: () => by(1), ArrowUp: () => by(-3), ArrowDown: () => by(3),
    Home: () => isoMonth(y, 1), End: () => isoMonth(y, 12), PageUp: () => by(-12), PageDown: () => by(12),
  }
  return moves[key]?.() ?? null
}

/** Unbounded where a bound is '' / null / undefined. */
export function inRange(v: string, min?: string | null, max?: string | null): boolean {
  return !(min && v < min) && !(max && v > max)
}

export function clamp(v: string, min?: string | null, max?: string | null): string {
  if (min && v < min) return min
  if (max && v > max) return max
  return v
}

/** Today, 'YYYY-MM-DD': on the browser's clock, or in an IANA time zone when the rules run on another clock. */
export function localToday(now: Date = new Date(), timeZone?: string): string {
  if (!timeZone) return isoDay(now.getFullYear(), now.getMonth() + 1, now.getDate())
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(now)
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return isoDay(part("year"), part("month"), part("day"))
}

function monthFromName(word: string): number | null {
  // Three letters at least: 'ma' could be March or May.
  const w = word.toLowerCase().replace(/\.$/, "")
  if (w.length < 3) return null
  const i = MONTHS.findIndex((m) => m.toLowerCase().startsWith(w))
  return i >= 0 ? i + 1 : null
}

function checkedDay(y: number, m: number, d: number): string | null {
  if (!Number.isFinite(y) || y < 1000 || y > 9999) return null
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m) ? isoDay(y, m, d) : null
}

export interface DayBounds {
  min?: string | null
  max?: string | null
}

/**
 * A two-digit year: the nearest year not far in the future comes first ('27' is 2027, '85' is 1985), but the field's
 * own range has the last word: '12/03/40' on a date of birth (max today) is 1940, not 2040.
 */
function dayWithYear(y: string, m: number, d: number, today: string, bounds?: DayBounds): string | null {
  if (y.length !== 2) return checkedDay(Number(y), m, d)
  const late = 2000 + Number(y)
  const near = late > Number(today.slice(0, 4)) + 20 ? late - 100 : late
  const far = near === late ? late - 100 : late
  const first = checkedDay(near, m, d)
  if (first && inRange(first, bounds?.min, bounds?.max)) return first
  const second = checkedDay(far, m, d)
  return second && inRange(second, bounds?.min, bounds?.max) ? second : (first ?? second)
}

/**
 * What someone typed into a date field, as 'YYYY-MM-DD', or null. Day first: 3/4/2026 is the 3rd of April. Accepts
 * the field's own display ('24 Oct 2026'), ISO ('2026-10-24'), 24/10/2026 with / . - or spaces, 24102026,
 * 'Oct 24 2026', and today / tomorrow / yesterday. `bounds` only steers a two-digit year's century.
 */
export function parseTypedDay(text: string, today: string, bounds?: DayBounds): string | null {
  const t = text.trim().toLowerCase().replace(/\s+/g, " ").replace(/,/g, "")
  if (!t) return null
  if (t === "today") return today
  if (t === "tomorrow") return addDays(today, 1)
  if (t === "yesterday") return addDays(today, -1)
  let hit = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t)
  if (hit) return checkedDay(Number(hit[1]), Number(hit[2]), Number(hit[3]))
  hit = /^(\d{1,2})[/.\- ](\d{1,2})[/.\- ](\d{4}|\d{2})$/.exec(t)
  if (hit) return dayWithYear(hit[3], Number(hit[2]), Number(hit[1]), today, bounds)
  hit = /^(\d{2})(\d{2})(\d{4})$/.exec(t)
  if (hit) return checkedDay(Number(hit[3]), Number(hit[2]), Number(hit[1]))
  hit = /^(\d{1,2})(?:st|nd|rd|th)?[ \-/]?([a-z]+\.?)[ \-/]?(\d{4}|\d{2})$/.exec(t)
  if (hit) {
    const m = monthFromName(hit[2])
    return m ? dayWithYear(hit[3], m, Number(hit[1]), today, bounds) : null
  }
  hit = /^([a-z]+\.?) (\d{1,2})(?:st|nd|rd|th)? (\d{4})$/.exec(t)
  if (hit) {
    const m = monthFromName(hit[1])
    return m ? checkedDay(Number(hit[3]), m, Number(hit[2])) : null
  }
  return null
}

/** 'October 2026', 'Oct 2026', '10/2026', '2026-10' → '2026-10', or null. */
export function parseTypedMonth(text: string): string | null {
  const t = text.trim().toLowerCase().replace(/\s+/g, " ").replace(/,/g, "")
  const month = (y: string, m: number | null) => (m && m >= 1 && m <= 12 ? isoMonth(Number(y), m) : null)
  let hit = /^(\d{4})-(\d{1,2})$/.exec(t)
  if (hit) return month(hit[1], Number(hit[2]))
  hit = /^(\d{1,2})[/.\- ](\d{4})$/.exec(t)
  if (hit) return month(hit[2], Number(hit[1]))
  hit = /^([a-z]+\.?)[ \-/]?(\d{4})$/.exec(t)
  return hit ? month(hit[2], monthFromName(hit[1])) : null
}

/** '24 Oct 2026': what a date field shows. */
export function formatDayField(iso: string | null | undefined): string {
  const p = splitDay(iso)
  return p ? `${p.d} ${MONTHS_SHORT[p.m - 1]} ${p.y}` : ""
}

/** 'October 2026': what a month field shows. */
export function formatMonthField(ym: string | null | undefined): string {
  const p = splitMonth(ym)
  return p ? `${MONTHS[p.m - 1]} ${p.y}` : ""
}

/** 'Friday 24 October 2026': the name a screen reader gives a day cell. */
export function formatDayLong(iso: string): string {
  const p = splitDay(iso)
  return p ? `${WEEKDAYS[weekday(iso)]} ${p.d} ${MONTHS[p.m - 1]} ${p.y}` : ""
}

/** '1 – 24 Oct 2026', '28 Sep – 4 Oct 2026', '1 Dec 2025 – 3 Jan 2026', 'From …', 'Until …'. */
export function formatRange(from: string, to: string): string {
  const a = splitDay(from)
  const b = splitDay(to)
  if (a && b) {
    if (from === to) return formatDayField(from)
    if (a.y === b.y && a.m === b.m) return `${a.d} – ${b.d} ${MONTHS_SHORT[b.m - 1]} ${b.y}`
    if (a.y === b.y) return `${a.d} ${MONTHS_SHORT[a.m - 1]} – ${b.d} ${MONTHS_SHORT[b.m - 1]} ${b.y}`
    return `${formatDayField(from)} – ${formatDayField(to)}`
  }
  if (a) return `From ${formatDayField(from)}`
  if (b) return `Until ${formatDayField(to)}`
  return ""
}
