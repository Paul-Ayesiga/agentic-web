/**
 * Official reference rates for showing US dollar amounts in East African shillings. Each rate is the one its own
 * central bank published, read on its website on CHECKED_AT. They are for display only, always marked approximate:
 * the central banks say their rates are indicative, and banks and forex bureaus set their own.
 *
 * Updating: read both pages again, copy the figures and the date each page shows, move RATE_DATE and CHECKED_AT,
 * and change apps/desk/public/desk-core.js RATES to match (a Desk test checks they agree).
 */
export const RATE_DATE = "2026-12-04"
export const CHECKED_AT = "2026-12-05"

export type CurrencyCode = "USD" | "UGX" | "KES"

export type Rate = {
  code: CurrencyCode
  name: string
  /** Units of this currency for one US dollar. */
  perUsd: number
  source: { agency: string; title: string; url: string; says: string } | null
}

export const RATES: Record<CurrencyCode, Rate> = {
  USD: { code: "USD", name: "US dollars", perUsd: 1, source: null },
  UGX: {
    code: "UGX",
    name: "Uganda shillings",
    perUsd: 4285.48,
    source: {
      agency: "Bank of Uganda",
      title: "Official Foreign Exchange Rates",
      url: "https://www.bou.or.ug/interest_rates_exchange_rates",
      says: "U.S. Dollar/Uganda Shillings (UGX), cross rate 4,285.48 (buying 4,280.48, selling 4,290.48), 04-Dec-2026",
    },
  },
  KES: {
    code: "KES",
    name: "Kenya shillings",
    perUsd: 130.2,
    source: {
      agency: "Central Bank of Kenya",
      title: "Daily KES Exchange Rates",
      url: "https://www.centralbank.go.ke/exchange-rates/",
      says: "US DOLLAR 130.2, 04/12/2026",
    },
  },
}

export const CURRENCY_CODES = Object.keys(RATES) as CurrencyCode[]

export const isCurrency = (v: unknown): v is CurrencyCode => typeof v === "string" && v in RATES

/** Digits after the point that Intl uses for this currency (UGX 0, KES and USD 2), so minor units match Money. */
export const minorDigits = (code: string) =>
  new Intl.NumberFormat("en", { style: "currency", currency: code }).resolvedOptions().maximumFractionDigits ?? 2

/** An amount in minor units of `from`, in minor units of `to`, through the US dollar, rounded to a whole unit. */
export function convertMinor(minor: number, from: CurrencyCode, to: CurrencyCode) {
  if (from === to) return minor
  const usd = minor / 10 ** minorDigits(from) / RATES[from].perUsd
  return Math.round(usd * RATES[to].perUsd * 10 ** minorDigits(to))
}
