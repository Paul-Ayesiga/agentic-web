import * as z from "zod/mini"

// Payload schemas for the checklist and the source catalogue. A payload is rendered only after it parses here, and
// it always comes from a site action's result, never from text the model wrote.

export const STATUS = z.enum(["user_input_needed", "source_check_needed", "prepared", "not_applicable", "unknown"])
export const ANSWER = z.enum(["yes", "no", "not_sure"])

export const refusalSchema = z.object({
  ok: z.literal(false),
  reason: z.string().check(z.minLength(1)),
  field: z.optional(z.string()),
})

const source = z.object({
  id: z.string(),
  agency: z.string(),
  publisher: z.string(),
  title: z.string(),
  url: z.url({ protocol: /^https$/ }),
  says: z.string(),
  mentionsCoffee: z.boolean(),
  pageDate: z.nullable(z.string()),
  checkedAt: z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/)),
})

const item = z.object({
  id: z.string(),
  stage: z.string(),
  title: z.string(),
  purpose: z.string(),
  applicability: z.string(),
  status: STATUS,
  who: z.string(),
  question: z.nullable(z.string()),
  answer: z.nullable(ANSWER),
  nextStep: z.nullable(z.string()),
  sources: z.array(source),
  caveats: z.array(z.string()),
  demo: z.boolean(),
})

export const readinessSchema = z.object({
  ok: z.literal(true),
  notice: z.string().check(z.minLength(1)),
  catalogueVersion: z.string(),
  assessedAt: z.iso.datetime(),
  request: z.object({
    origin: z.string(),
    destination: z.string(),
    commodity: z.string(),
    commodityLabel: z.string(),
    quantityKg: z.number().check(z.positive()),
    bags: z.number(),
    shipDate: z.nullable(z.object({ date: z.string(), weekday: z.string(), daysFromToday: z.number() })),
    sellingTo: z.nullable(z.string()),
  }),
  method: z.string(),
  summary: z.record(STATUS, z.number()),
  items: z.array(item),
  disclaimer: z.array(z.string()),
})

export type Refusal = z.infer<typeof refusalSchema>
export type Readiness = z.infer<typeof readinessSchema>
export type ReadinessItem = Readiness["items"][number]
export type Source = ReadinessItem["sources"][number]
export type Status = z.infer<typeof STATUS>
export type Answer = z.infer<typeof ANSWER>
