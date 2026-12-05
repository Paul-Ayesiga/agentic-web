import { useEffect, useMemo, useState } from "react"

import { refusalSchema, shipmentQuoteSchema, type Refusal } from "@/genui/schemas"
import { core, RESULT_EVENT } from "@/lib/core"

/** Ugandan coffee is traded in 60 kg bags, so the form asks in bags first. */
export const BAG_KG = 60

/** The form's values, as the controls hold them (weight stays text while it is typed). */
export type ShipmentInput = {
  origin: string
  destination: string
  commodity: string
  weight: string
  weightUnit: "bags" | "kg"
  shipDate: string
  handling: string[]
}

type ActionResult = { action: string; result: unknown }

function initialInput(): ShipmentInput {
  return {
    origin: core.ORIGIN_CITIES[0] ?? "",
    destination: core.DESTINATION_CITIES[0] ?? "",
    commodity: core.COMMODITIES[0]?.id ?? "",
    weight: "10",
    weightUnit: "bags",
    shipDate: core.addDays(core.todayIso(), 2),
    handling: [],
  }
}

/** The weight in kilograms, as the core takes it. Empty stays NaN, so the core refuses it with its own message. */
export function weightKg(input: ShipmentInput) {
  const typed = input.weight.trim()
  const value = typed === "" ? Number.NaN : Number(typed)
  return input.weightUnit === "bags" ? value * BAG_KG : value
}

function toArgs(input: ShipmentInput) {
  const { origin, destination, commodity, shipDate, handling } = input
  return { origin, destination, commodity, shipDate, handling, weightKg: weightKg(input) }
}

/**
 * One shipment, edited by the visitor or by the assistant. The form re-estimates on every change with the same
 * rules the agent's action runs. When the assistant estimates, the form takes its inputs and the page shows the
 * action's exact result until the visitor changes something.
 */
export function useShipment() {
  const [input, setInput] = useState(initialInput)
  const [fromAssistant, setFromAssistant] = useState<unknown>(null)
  const [assistantRefusal, setAssistantRefusal] = useState<Refusal | null>(null)
  const estimate = useMemo(() => core.estimateRouteQuote(toArgs(input)), [input])

  useEffect(() => {
    const onResult = (event: Event) => {
      const { action, result } = (event as CustomEvent<ActionResult>).detail
      if (action !== "estimate_route_quote") return
      const quote = shipmentQuoteSchema.safeParse(result)
      if (quote.success) {
        const { request } = quote.data
        setInput({
          origin: request.origin,
          destination: request.destination,
          commodity: request.commodity,
          weight: String(request.weightKg),
          weightUnit: "kg",
          shipDate: request.shipDate.date,
          handling: request.handling,
        })
        setFromAssistant(result)
        setAssistantRefusal(null)
        return
      }
      const refusal = refusalSchema.safeParse(result)
      if (refusal.success) setAssistantRefusal(refusal.data)
    }
    window.addEventListener(RESULT_EVENT, onResult)
    return () => window.removeEventListener(RESULT_EVENT, onResult)
  }, [])

  const update = (changes: Partial<ShipmentInput>) => {
    setInput((current) => ({ ...current, ...changes }))
    setFromAssistant(null)
    setAssistantRefusal(null)
  }

  const refusal = refusalSchema.safeParse(estimate)
  return {
    input,
    update,
    result: fromAssistant ?? estimate,
    source: fromAssistant ? ("assistant" as const) : ("form" as const),
    fieldError: refusal.success && !fromAssistant ? refusal.data : null,
    assistantRefusal,
  }
}
