import { CircleXIcon, PackageSearchIcon } from "lucide-react"
import type { ReactNode } from "react"
import type * as z from "zod/mini"

import { Alert, AlertDescription, AlertTitle } from "@tradebridge/ui/components/alert"
import { EmptyState } from "@tradebridge/ui/kit/states"

import { refusalSchema, shipmentQuoteSchema } from "./schemas"
import { ShipmentQuote } from "./ShipmentQuote"

// Typed GenUI registry: each component type has one schema and one React component.
// Only types listed here can render, and only with a payload that parses.

function entry<S extends z.ZodMiniType>(schema: S, render: (data: z.infer<S>) => ReactNode) {
  return { schema, render: (data: unknown) => render(data as z.infer<S>) }
}

const registry = {
  shipment_quote: entry(shipmentQuoteSchema, (data) => <ShipmentQuote data={data} />),
  // The same validated estimate, one row per option: what a partner page embeds (?view=card).
  shipment_quote_compact: entry(shipmentQuoteSchema, (data) => <ShipmentQuote data={data} compact />),
  // route_comparison and agent_activity come in step 9; document_checklist and
  // order_summary in Milestone 2, once a site action returns their data.
}

export type GenUIType = keyof typeof registry

export function GenUIView({ type, data }: { type: GenUIType; data: unknown }) {
  const refusal = refusalSchema.safeParse(data)
  if (refusal.success) {
    // The form shows the reason at its field; here the result area says what is missing.
    return <EmptyState icon={PackageSearchIcon} title="Complete the shipment to see an estimate" description={refusal.data.reason} />
  }
  const { schema, render } = registry[type]
  const parsed = schema.safeParse(data)
  if (!parsed.success) {
    // Never fall back to showing the raw payload.
    console.error(`GenUI payload for ${type} failed validation`, parsed.error.issues)
    return (
      <Alert variant="destructive">
        <CircleXIcon aria-hidden />
        <AlertTitle>This estimate could not be shown</AlertTitle>
        <AlertDescription>Change any detail of the shipment to estimate again.</AlertDescription>
      </Alert>
    )
  }
  return render(parsed.data)
}
