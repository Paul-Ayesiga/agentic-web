import { moneyParts } from "../../lib/format"
import { cn } from "../../lib/utils"

export { moneyParts }

/**
 * Money with its currency code set small and quiet before the figure (emart): "UGX 48,200,000" reads as a number
 * first, a currency second. A negative amount is red and carries a minus sign, so it reads without colour.
 */
export function Money({
  minor,
  currency,
  hideCode = false,
  className,
}: {
  /** Integer minor units: 1999 cents, 123456 UGX. */
  minor: number
  /** ISO 4217 code: "EUR", "UGX". */
  currency: string
  hideCode?: boolean
  className?: string
}) {
  const { negative, figure, currency: code } = moneyParts(minor, currency)
  return (
    <span
      className={cn(
        "inline-flex items-baseline gap-1 whitespace-nowrap tabular",
        negative && "text-destructive-foreground",
        className,
      )}
    >
      {!hideCode && (
        <span className={cn("font-mono text-xs font-medium", !negative && "text-muted-foreground")}>{code}</span>
      )}
      <span>
        {negative && "−"}
        {figure}
      </span>
    </span>
  )
}
