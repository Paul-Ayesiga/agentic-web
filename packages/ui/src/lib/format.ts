/**
 * Formatting for numbers, money and time. Every figure on screen goes through here, so a page never formats on its
 * own and figures read the same everywhere. Locale and time zone come from the browser.
 *
 * Two kinds of time, never mixed:
 * - A calendar day ('2026-12-07') or month ('2026-12') is the same day everywhere. It is formatted in UTC, because
 *   JavaScript reads those strings as UTC midnight, so the reader's zone can never move it to the day before.
 * - An instant (a Date, or an ISO timestamp with a time) is shown on the reader's clock, with the zone named.
 */

const number = new Intl.NumberFormat(undefined)
const compact = new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 })
const percent = new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 1 })

export const formatNumber = (value: number) => number.format(value)
export const formatCompact = (value: number) => compact.format(value)
/** A ratio as a percentage: 0.125 → "12.5%". */
export const formatPercent = (ratio: number) => percent.format(ratio)

/** Money held as integer minor units, for example 123456 UGX or 1999 cents. */
export function formatMoney(minor: number, currency: string) {
  const format = new Intl.NumberFormat(undefined, { style: "currency", currency })
  const digits = format.resolvedOptions().maximumFractionDigits ?? 2
  return format.format(minor / 10 ** digits)
}

/** An amount's figure and currency code apart, so the code can be set quiet: { negative, figure: "48,200,000", currency: "UGX" }. */
export function moneyParts(minor: number, currency: string) {
  const format = new Intl.NumberFormat(undefined, { style: "currency", currency, currencyDisplay: "code" })
  const digits = format.resolvedOptions().maximumFractionDigits ?? 2
  const figure = format
    .formatToParts(Math.abs(minor) / 10 ** digits)
    .filter((part) => part.type !== "currency" && part.type !== "literal")
    .map((part) => part.value)
    .join("")
  return { negative: minor < 0, figure, currency: currency.toUpperCase() }
}

/** The time in an IANA time zone and its offset: { time: "14:05", offset: "GMT+3" }. */
export function formatTimeIn(at: Date | number, timeZone: string) {
  const time = new Intl.DateTimeFormat(undefined, { timeStyle: "short", timeZone }).format(at)
  const offset = new Intl.DateTimeFormat(undefined, { timeZone, timeZoneName: "shortOffset" })
    .formatToParts(at)
    .find((part) => part.type === "timeZoneName")?.value
  return { time, offset }
}

// timeStyle cannot be combined with timeZoneName, so the date-time parts are spelled out.
const dateTime = new Intl.DateTimeFormat(undefined, { year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" })
const date = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" })
const calendarDay = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" })
const time = new Intl.DateTimeFormat(undefined, { timeStyle: "short" })
const isCalendar = (at: unknown): at is string => typeof at === "string" && /^\d{4}-\d{2}(-\d{2})?$/.test(at)
const relative = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" })

/** An instant on the reader's clock, with its zone: "Dec 5, 2026, 2:05 PM GMT+3". */
export const formatDateTime = (at: Date | string) => dateTime.format(new Date(at))
/** "Dec 7, 2026". A 'YYYY-MM-DD' string is a calendar day and shows as that day in every time zone. */
export const formatDate = (at: Date | string) => (isCalendar(at) ? calendarDay : date).format(new Date(at))
export const formatTime = (at: Date | string) => time.format(new Date(at))
const weekday = new Intl.DateTimeFormat(undefined, { weekday: "long" })
/** A weekday's name, 1 Monday … 7 Sunday: "Monday". */
export const formatWeekday = (day: number) => weekday.format(new Date(2024, 0, day))
/** A clock time "HH:MM" in the reader's style: "14:30" or "2:30 PM". */
export const formatClock = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number)
  return time.format(new Date(2000, 0, 1, h ?? 0, m ?? 0))
}
const month = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" })
const calendarMonth = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric", timeZone: "UTC" })
/** "October 2026". A 'YYYY-MM' or 'YYYY-MM-DD' string shows as that month in every time zone. */
export const formatMonth = (at: Date | string | number) => (isCalendar(at) ? calendarMonth : month).format(new Date(at))

const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["second", 60],
  ["minute", 60],
  ["hour", 24],
  ["day", 7],
  ["week", 4.35],
  ["month", 12],
  ["year", Infinity],
]

/** "3 minutes ago", "in 2 days". */
export function formatRelative(at: Date | string, now: Date = new Date()) {
  let amount = (new Date(at).getTime() - now.getTime()) / 1000
  for (const [unit, size] of STEPS) {
    if (Math.abs(amount) < size) return relative.format(Math.round(amount), unit)
    amount /= size
  }
  return relative.format(Math.round(amount), "year")
}

/** "840 KB", "4.2 MB". */
export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${formatNumber(bytes)} B`
  if (bytes < 1024 ** 2) return `${formatNumber(Math.round(bytes / 1024))} KB`
  return `${formatNumber(Math.round((bytes / 1024 ** 2) * 10) / 10)} MB`
}
