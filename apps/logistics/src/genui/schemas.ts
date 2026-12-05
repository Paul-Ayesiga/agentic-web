import * as z from "zod/mini"

// Payload schemas for GenUI components. A payload is rendered only after it parses here,
// and it always comes from a site action's result, never from text the model wrote.
// zod/mini: the same checks as zod, written as functions so the bundle keeps only the ones used here.

const dated = z.object({ date: z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/)), weekday: z.string() })

export const refusalSchema = z.object({
  ok: z.literal(false),
  reason: z.string().check(z.minLength(1)),
  field: z.optional(z.string()),
})

export const shipmentQuoteSchema = z.object({
  ok: z.literal(true),
  demo: z.literal(true),
  notice: z.string().check(z.minLength(1)),
  tariffVersion: z.string(),
  estimatedAt: z.iso.datetime(),
  currency: z.string().check(z.length(3)),
  request: z.object({
    routeId: z.string(),
    origin: z.string(),
    destination: z.string(),
    commodity: z.string(),
    commodityLabel: z.string(),
    weightKg: z.number().check(z.positive()),
    shipDate: dated,
    handling: z.array(z.string()),
  }),
  options: z.array(z.object({
    serviceId: z.string(),
    name: z.string(),
    summary: z.string(),
    mode: z.enum(["road", "air"]),
    via: z.string(),
    transitDays: z.object({ min: z.int(), max: z.int() }),
    estimatedArrival: z.object({ earliest: dated, latest: dated }),
    breakdown: z.array(z.object({ label: z.string(), amountMinor: z.int() })),
    totalMinor: z.int().check(z.nonnegative()),
  })).check(z.minLength(1)),
  unavailableOptions: z.array(z.object({ serviceId: z.string(), name: z.string(), reason: z.string() })),
  assumptions: z.array(z.string()),
  exclusions: z.array(z.string()),
})

export type ShipmentQuote = z.infer<typeof shipmentQuoteSchema>
export type Refusal = z.infer<typeof refusalSchema>
