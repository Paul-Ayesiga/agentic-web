import { useId, useSyncExternalStore } from "react"

import { CURRENCY_CODES, RATES, RATE_DATE, convertMinor, isCurrency, type CurrencyCode } from "../lib/fx"
import { formatDate, formatMoney } from "../lib/format"
import { cn } from "../lib/utils"
import { Money } from "./display/money"
import { Segmented } from "./fields/segmented"

const KEY = "tradebridge-currency"
const EVENT = "tradebridge:currency"

// A ?currency= in the link wins (a partner page shows its embedded card in the embedding page's currency); otherwise
// the visitor's last choice on this site; otherwise Uganda shillings, the seller's own currency.
let current: CurrencyCode = (() => {
  const linked = new URLSearchParams(location.search).get("currency")
  if (isCurrency(linked)) return linked
  try {
    const kept = localStorage.getItem(KEY)
    if (isCurrency(kept)) return kept
  } catch {
    // Storage blocked: the default holds.
  }
  return "UGX"
})()

const subscribe = (onChange: () => void) => {
  window.addEventListener(EVENT, onChange)
  return () => window.removeEventListener(EVENT, onChange)
}

/** The currency this site shows money in, as the visitor chose it. */
export function useDisplayCurrency() {
  return useSyncExternalStore(subscribe, () => current)
}

export function setDisplayCurrency(code: CurrencyCode) {
  current = code
  try {
    localStorage.setItem(KEY, code)
  } catch {
    // Not kept; the choice holds until the page closes.
  }
  window.dispatchEvent(new Event(EVENT))
}

/** The same as a string, for hints and descriptions: "≈ UGX 1,435,636" or "USD 335.00". */
export function useMoneyText() {
  const display = useDisplayCurrency()
  return (minor: number, currency: string) =>
    !isCurrency(currency) || display === currency ? formatMoney(minor, currency) : `≈ ${formatMoney(convertMinor(minor, currency, display), display)}`
}

const OPTIONS = CURRENCY_CODES.map((code) => ({ value: code, label: code }))

/** "Show prices in USD | UGX | KES". */
export function CurrencyPicker({ label = "Show prices in", size = "sm" }: { label?: string; size?: "sm" | "default" }) {
  const value = useDisplayCurrency()
  const id = useId()
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span id={id} className="text-sm text-muted-foreground">{label}</span>
      <Segmented size={size} aria-labelledby={id} options={OPTIONS} value={value} onValueChange={setDisplayCurrency} />
    </div>
  )
}

/**
 * An amount in the visitor's chosen currency. When that is not the amount's own currency, the converted figure is
 * marked ≈ and the original follows it, so nothing reads as a price in shillings that nobody quoted.
 */
export function DisplayMoney({ minor, currency, className, align = "end" }: { minor: number; currency: string; className?: string; align?: "start" | "end" }) {
  const display = useDisplayCurrency()
  if (!isCurrency(currency) || display === currency) return <Money minor={minor} currency={currency} className={className} />
  return (
    <span className={cn("inline-flex flex-col gap-0.5", align === "end" ? "items-end" : "items-start")}>
      <span className={cn("whitespace-nowrap", className)}>
        <span aria-hidden>≈ </span>
        <span className="sr-only">about </span>
        <Money minor={convertMinor(minor, currency, display)} currency={display} />
      </span>
      <Money minor={minor} currency={currency} className="text-xs font-normal text-muted-foreground" />
    </span>
  )
}

/** Where a converted amount's rate comes from; nothing when no amount is converted. */
export function RateNote({ from }: { from: string }) {
  const display = useDisplayCurrency()
  if (!isCurrency(from) || display === from) return null
  const shown = [from, display].map((c) => RATES[c as CurrencyCode]).filter((r) => r.source)
  return (
    <p className="text-xs text-muted-foreground">
      ≈ amounts are approximate, converted at{" "}
      {shown.map((r, n) => (
        <span key={r.code}>
          {n > 0 && " and "}
          <a href={r.source!.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-foreground">
            {r.source!.agency}'s rate
          </a>{" "}
          (USD 1 = {r.code} {new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(r.perUsd)})
        </span>
      ))}{" "}
      of {formatDate(RATE_DATE)}. Banks and forex bureaus set their own rates.
    </p>
  )
}
