import { useEffect, useMemo, useState } from "react"

import { readinessSchema, refusalSchema, type Answer, type Refusal } from "@/genui/schemas"
import { core, RESULT_EVENT } from "@/lib/core"

/** The shipment as the controls hold it. Answers are the visitor's own and never leave this page in a link. */
export type Shipment = {
  destination: string
  /** Where the buyer is: "kenya", or a country the coffee ships on to. */
  sellingTo: string
  commodity: string
  quantityKg: number | ""
  shipDate: string
  answers: Partial<Record<string, Answer>>
}

type ActionResult = { action: string; arguments: Record<string, unknown>; result: unknown }

function initialShipment(): Shipment {
  return { destination: core.MARKETS[0]!.city, sellingTo: "kenya", commodity: core.COMMODITIES[0]!.id, quantityKg: 500, shipDate: core.addDays(core.todayIso(), 7), answers: {} }
}

/**
 * A shipment passed in the page's link, as TradeBridge Desk sends it:
 * ?destination=Nairobi&commodity=green_coffee&quantityKg=500&shipDate=2026-12-12&sellingTo=canada
 * It only fills the form. The core checks it like anything typed and refuses what it cannot check.
 */
function fromLink(shipment: Shipment): Shipment {
  const q = new URLSearchParams(location.search)
  const kg = Number(q.get("quantityKg"))
  return {
    ...shipment,
    ...(q.get("destination") && { destination: q.get("destination")!.split(",")[0]!.trim() }),
    ...(q.get("commodity") && { commodity: q.get("commodity")! }),
    ...(q.get("sellingTo") && { sellingTo: q.get("sellingTo")! }),
    ...(Number.isFinite(kg) && kg > 0 && { quantityKg: kg }),
    ...(q.get("shipDate") && { shipDate: q.get("shipDate")! }),
  }
}

const args = (s: Shipment) => ({
  destination: s.destination,
  sellingTo: s.sellingTo,
  commodity: s.commodity,
  quantityKg: s.quantityKg === "" ? Number.NaN : s.quantityKg,
  shipDate: s.shipDate || undefined,
  answers: Object.fromEntries(Object.entries(s.answers).filter(([, v]) => v)),
})

/** The checklist for a shipment, by the same rules the agent's action runs. */
export const checklistFor = (s: Shipment) => core.assessReadiness(args(s))

/**
 * One shipment, edited by the visitor or by the assistant. The page checks again on every change. When the
 * assistant builds a checklist, the form takes its inputs and the page shows the action's exact result until the
 * visitor changes something.
 */
export function useChecklist() {
  const [shipment, setShipment] = useState(() => fromLink(initialShipment()))
  const [assistant, setAssistant] = useState<unknown>(null)
  const [assistantRefusal, setAssistantRefusal] = useState<Refusal | null>(null)
  const computed = useMemo(() => checklistFor(shipment), [shipment])

  useEffect(() => {
    const onResult = (event: Event) => {
      const { action, arguments: a, result } = (event as CustomEvent<ActionResult>).detail
      if (action !== "assess_readiness") return
      const refusal = refusalSchema.safeParse(result)
      if (refusal.success) {
        setAssistantRefusal(refusal.data)
        return
      }
      const parsed = readinessSchema.safeParse(result)
      if (!parsed.success) return
      const { request } = parsed.data
      const answers = (a.answers && typeof a.answers === "object" ? a.answers : {}) as Shipment["answers"]
      setShipment((current) => ({ ...current, destination: request.destination.split(",")[0]!, sellingTo: core.SELL_TO.find((t) => t.country === request.sellingTo)?.id ?? "kenya", commodity: request.commodity, quantityKg: request.quantityKg, shipDate: request.shipDate?.date ?? current.shipDate, answers }))
      setAssistant(result)
      setAssistantRefusal(null)
    }
    window.addEventListener(RESULT_EVENT, onResult)
    return () => window.removeEventListener(RESULT_EVENT, onResult)
  }, [])

  const update = (changes: Partial<Shipment>) => {
    setShipment((current) => ({ ...current, ...changes }))
    setAssistant(null)
    setAssistantRefusal(null)
  }
  const answer = (id: string, value: Answer) => update({ answers: { ...shipment.answers, [id]: value } })

  return {
    shipment,
    update,
    answer,
    result: assistant ?? computed,
    source: assistant ? ("assistant" as const) : ("form" as const),
    assistantRefusal,
  }
}

/** The checklist for the shipment in the page's link, with no answers: what a partner's embed shows. */
export const linkedChecklist = () => checklistFor(fromLink(initialShipment()))
