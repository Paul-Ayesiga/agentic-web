import { CircleSlashIcon, FlaskConicalIcon, WalletIcon, ZapIcon } from "lucide-react"

import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@tradebridge/ui/components/card"
import { CurrencyPicker, DisplayMoney, RateNote, useMoneyText } from "@tradebridge/ui/kit/currency"
import { Stat, StatGrid } from "@tradebridge/ui/kit/stat"
import { StatusBadge } from "@tradebridge/ui/kit/status-badge"
import { formatDate, formatDateTime, formatNumber } from "@tradebridge/ui/lib/format"

import { QuoteOption } from "./QuoteOption"
import type { ShipmentQuote as Quote } from "./schemas"

function NoteList({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="min-w-0">
      <h4 className="text-sm font-semibold">{title}</h4>
      <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-sm text-muted-foreground">
        {lines.map((line) => <li key={line}>{line}</li>)}
      </ul>
    </div>
  )
}

/** One option as a single row: for the compact card a partner page embeds. */
function OptionRow({ option, currency, tags }: { option: Quote["options"][number]; currency: string; tags: string[] }) {
  return (
    <li className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
          {option.name}
          {tags.map((tag) => <span key={tag} className="rounded-md bg-success-soft px-1.5 py-0.5 text-xs font-medium text-success-foreground">{tag}</span>)}
        </p>
        <p className="text-sm text-muted-foreground">
          {option.transitDays.min} to {option.transitDays.max} days · arrives {formatDate(option.estimatedArrival.earliest.date)} to {formatDate(option.estimatedArrival.latest.date)}
        </p>
      </div>
      <DisplayMoney minor={option.totalMinor} currency={currency} className="shrink-0 font-semibold" />
    </li>
  )
}

/**
 * The GenUI shipment_quote component: a validated estimate_route_quote result, as a plain answer first.
 * `compact` keeps one row per option and folds the notes away, for a partner page that embeds it.
 */
export function ShipmentQuote({ data, compact = false }: { data: Quote; compact?: boolean }) {
  const { request, currency, options } = data
  const money = useMoneyText()
  const cheapest = options[0]!
  const fastest = options.reduce((best, o) => (o.transitDays.min < best.transitDays.min ? o : best))
  const arrives = (o: Quote["options"][number]) => `arrives ${formatDate(o.estimatedArrival.earliest.date)} to ${formatDate(o.estimatedArrival.latest.date)}`
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading text-2xl font-bold">{compact ? "Ways to send it" : "Your estimate"}</CardTitle>
        <CardDescription className="text-sm">
          {formatNumber(request.weightKg)} kg of {request.commodityLabel.toLowerCase()}, {request.origin} to {request.destination}, leaving {formatDate(request.shipDate.date)}
        </CardDescription>
        <CardAction>
          <StatusBadge tone="warning" icon={FlaskConicalIcon}>Demo estimate</StatusBadge>
        </CardAction>
      </CardHeader>
      <CardContent className={compact ? "flex flex-col gap-4" : "flex flex-col gap-8"}>
        {/* The embed is a list of rows that already marks the cheapest and the fastest; the page leads with both. */}
        {!compact && (
          <>
            <CurrencyPicker />
            <StatGrid className="xl:grid-cols-2">
              <Stat label="Cheapest" icon={WalletIcon} value={<DisplayMoney minor={cheapest.totalMinor} currency={currency} />} hint={`${cheapest.name}, ${arrives(cheapest)}`} />
              <Stat label="Fastest" icon={ZapIcon} value={`${fastest.transitDays.min} to ${fastest.transitDays.max} days`} hint={`${fastest.name}, ${money(fastest.totalMinor, currency)}`} />
            </StatGrid>
          </>
        )}

        <section aria-labelledby="all-options" className="flex flex-col gap-4">
          <h3 id="all-options" className={compact ? "sr-only" : "text-lg font-semibold"}>All options, cheapest first</h3>
          {compact ? (
            <ul className="flex flex-col divide-y">
              {options.map((option) => (
                <OptionRow key={option.serviceId} option={option} currency={currency}
                  tags={options.length > 1 ? [option === cheapest && "Cheapest", option === fastest && "Fastest"].filter((t): t is string => !!t) : []} />
              ))}
            </ul>
          ) : (
            <ul className="flex flex-col gap-4">
              {options.map((option) => (
                <QuoteOption key={option.serviceId} option={option} currency={currency}
                  cheapest={options.length > 1 && option === cheapest} fastest={options.length > 1 && option === fastest} />
              ))}
            </ul>
          )}
          {data.unavailableOptions.length > 0 && (
            <ul className="flex flex-col gap-1.5 text-sm text-muted-foreground" aria-label="Options that cannot carry this shipment">
              {data.unavailableOptions.map((option) => (
                <li key={option.serviceId} className="flex items-start gap-2">
                  <CircleSlashIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
                  {option.name} cannot carry this shipment. {option.reason}
                </li>
              ))}
            </ul>
          )}
        </section>

        {compact ? (
          <details className="text-sm">
            <summary className="cursor-pointer font-medium">What this price includes and leaves out</summary>
            <div className="mt-3 grid gap-6 sm:grid-cols-2">
              <NoteList title="This price does not include" lines={data.exclusions} />
              <NoteList title="This estimate assumes" lines={data.assumptions} />
            </div>
          </details>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2">
            <NoteList title="This price does not include" lines={data.exclusions} />
            <NoteList title="This estimate assumes" lines={data.assumptions} />
          </div>
        )}
      </CardContent>
      <CardFooter className="flex flex-wrap gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <div className="w-full"><RateNote from={currency} /></div>
        <span className="font-semibold text-warning-foreground">{data.notice}</span>
        <span aria-hidden>·</span>
        <span>Tariff <span className="font-mono">{data.tariffVersion}</span></span>
        <span aria-hidden>·</span>
        <span>Worked out {formatDateTime(data.estimatedAt)}</span>
      </CardFooter>
    </Card>
  )
}
