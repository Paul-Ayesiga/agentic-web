import * as z from "zod/mini"

// Payload schemas for the match list and the RFQ draft. A payload is rendered only after it parses here, and it
// always comes from a site action's result, never from text the model wrote.

const dated = z.object({ date: z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/)), weekday: z.string() })

export const refusalSchema = z.object({
  ok: z.literal(false),
  reason: z.string().check(z.minLength(1)),
  field: z.optional(z.string()),
})

const buyer = z.object({
  buyerId: z.string(),
  label: z.string(),
  kind: z.string(),
  city: z.string(),
  country: z.string(),
  basedIn: z.string(),
  profile: z.string(),
  buys: z.array(z.string()),
  usualLotKg: z.object({ min: z.number(), max: z.number() }),
  recordType: z.literal("demo_fixture"),
  source: z.string(),
  checkedAt: z.string(),
  contactability: z.literal("not_contactable"),
  fit: z.enum(["strong", "partial"]),
  reasons: z.array(z.string()),
})

export const buyerSearchSchema = z.object({
  ok: z.literal(true),
  demo: z.literal(true),
  notice: z.string().check(z.minLength(1)),
  catalogueVersion: z.string(),
  searchedAt: z.iso.datetime(),
  request: z.object({ destination: z.string(), commodity: z.string(), commodityLabel: z.string(), quantityKg: z.number().check(z.positive()) }),
  method: z.string(),
  matches: z.array(buyer),
  notMatched: z.array(z.object({ buyerId: z.string(), label: z.string(), reason: z.string() })),
  caveats: z.array(z.string()),
})

export const rfqDraftSchema = z.object({
  ok: z.literal(true),
  demo: z.literal(true),
  notice: z.string().check(z.minLength(1)),
  status: z.literal("draft_not_sent"),
  preparedAt: z.iso.datetime(),
  buyer,
  request: z.object({ destination: z.string(), commodity: z.string(), quantityKg: z.number(), shipDate: dated, handling: z.array(z.string()) }),
  subject: z.string(),
  body: z.string(),
  placeholders: z.array(z.string()),
  reviewNotes: z.array(z.string()),
})

export type Refusal = z.infer<typeof refusalSchema>
export type BuyerSearch = z.infer<typeof buyerSearchSchema>
export type BuyerMatch = BuyerSearch["matches"][number]
export type RfqDraft = z.infer<typeof rfqDraftSchema>
