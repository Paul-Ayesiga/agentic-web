import { useEffect, useMemo, useState } from "react"

import { buyerSearchSchema, refusalSchema, rfqDraftSchema, type Refusal } from "@/genui/schemas"
import { core, RESULT_EVENT } from "@/lib/core"

/** The lot as the controls hold it. The market is its city, as the core takes it. */
export type Lot = {
  destination: string
  commodity: string
  quantityKg: number | ""
  shipDate: string
  handling: string[]
  /** The buyer an RFQ is drafted to, or null before one is picked. */
  buyerId: string | null
}

type ActionResult = { action: string; result: unknown }

function initialLot(): Lot {
  return {
    destination: core.MARKETS[0]!.city,
    commodity: core.COMMODITIES[0]!.id,
    quantityKg: 500,
    shipDate: core.addDays(core.todayIso(), 7),
    handling: [],
    buyerId: null,
  }
}

/**
 * A lot passed in the page's link, as TradeBridge Desk sends it:
 * ?destination=Nairobi&commodity=green_coffee&quantityKg=500&shipDate=2026-12-12&handling=moisture_protection&buyerId=demo-buyer-a
 * It only fills the form. The core checks it like anything typed and refuses what it cannot match.
 */
function fromLink(lot: Lot): Lot {
  const q = new URLSearchParams(location.search)
  const kg = Number(q.get("quantityKg"))
  return {
    ...lot,
    ...(q.get("destination") && { destination: q.get("destination")!.split(",")[0]!.trim() }),
    ...(q.get("commodity") && { commodity: q.get("commodity")! }),
    ...(Number.isFinite(kg) && kg > 0 && { quantityKg: kg }),
    ...(q.get("shipDate") && { shipDate: q.get("shipDate")! }),
    ...(q.has("handling") && { handling: q.getAll("handling").flatMap((h) => h.split(",")).filter(Boolean) }),
    ...(q.get("buyerId") && { buyerId: q.get("buyerId")! }),
  }
}

const searchArgs = (lot: Lot) => ({ destination: lot.destination, commodity: lot.commodity, quantityKg: lot.quantityKg === "" ? Number.NaN : lot.quantityKg })
const draftArgs = (lot: Lot) => ({ ...searchArgs(lot), buyerId: lot.buyerId, shipDate: lot.shipDate, handling: lot.handling })

/** Matches and draft for a lot, by the same rules the agent's actions run. */
export function resultsFor(lot: Lot) {
  return { search: core.searchBuyers(searchArgs(lot)), draft: lot.buyerId ? core.draftRfq(draftArgs(lot)) : null }
}

/**
 * One lot, edited by the visitor or by the assistant. The page matches again on every change. When the assistant
 * searches or drafts, the form takes its inputs and the page shows the action's exact result until the visitor
 * changes something.
 */
export function useSearch() {
  const [lot, setLot] = useState(() => fromLink(initialLot()))
  const [assistant, setAssistant] = useState<{ search?: unknown; draft?: unknown } | null>(null)
  const [assistantRefusal, setAssistantRefusal] = useState<Refusal | null>(null)
  const computed = useMemo(() => resultsFor(lot), [lot])

  useEffect(() => {
    const onResult = (event: Event) => {
      const { action, result } = (event as CustomEvent<ActionResult>).detail
      if (action !== "search_buyers" && action !== "draft_rfq") return
      const refusal = refusalSchema.safeParse(result)
      if (refusal.success) {
        setAssistantRefusal(refusal.data)
        return
      }
      const search = buyerSearchSchema.safeParse(result)
      if (action === "search_buyers" && search.success) {
        const { request } = search.data
        setLot((current) => ({ ...current, destination: request.destination.split(",")[0]!, commodity: request.commodity, quantityKg: request.quantityKg, buyerId: null }))
        setAssistant({ search: result })
        setAssistantRefusal(null)
        return
      }
      const draft = rfqDraftSchema.safeParse(result)
      if (action === "draft_rfq" && draft.success) {
        const { request, buyer } = draft.data
        const next = { destination: request.destination.split(",")[0]!, commodity: request.commodity, quantityKg: request.quantityKg, shipDate: request.shipDate.date, handling: request.handling, buyerId: buyer.buyerId }
        setLot((current) => ({ ...current, ...next }))
        // The match list for the drafted lot comes from the same rules, so it agrees with the draft.
        setAssistant((current) => ({ search: current?.search ?? core.searchBuyers(searchArgs({ ...initialLot(), ...next })), draft: result }))
        setAssistantRefusal(null)
      }
    }
    window.addEventListener(RESULT_EVENT, onResult)
    return () => window.removeEventListener(RESULT_EVENT, onResult)
  }, [])

  const update = (changes: Partial<Lot>) => {
    setLot((current) => ({ ...current, ...changes }))
    setAssistant(null)
    setAssistantRefusal(null)
  }

  return {
    lot,
    update,
    search: assistant?.search ?? computed.search,
    draft: assistant?.draft ?? computed.draft,
    source: assistant ? ("assistant" as const) : ("form" as const),
    assistantRefusal,
  }
}

/** The matches and draft for the lot in the page's link, worked out by the same core as the form and the agent. */
export const linkedResults = () => resultsFor(fromLink(initialLot()))
