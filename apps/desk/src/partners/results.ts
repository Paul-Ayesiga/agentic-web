import type { Turn } from "@tradebridge/ui/agent/activity"

import type { Draft } from "@/brief/useBrief"
import { core } from "@/lib/core"

const text = (v: unknown) => (typeof v === "string" ? v : "")
const list = (v: unknown) => (Array.isArray(v) ? v.map(String) : [])
const LOGISTICS_HOST = new URL(core.LOGISTICS.site).host
const BUYERS_HOST = new URL(core.BUYERS.site).host
const TRADEREADY_HOST = new URL(core.TRADEREADY.site).host

/**
 * For each partner tool, a link to the partner's own page showing its latest successful result for this brief, from
 * the exact arguments its agent ran with, as the runtime's trace recorded them. Newest first; a result for another
 * brief is skipped, so the workspace never shows a card that does not match the form.
 */
export function partnerResults(draft: Draft, turns: Turn[]): Partial<Record<string, string>> {
  const city = core.DESTINATIONS.find((d) => d.id === draft.destination)?.city.toLowerCase()
  if (!city) return {}
  const sameLot = (a: Record<string, unknown>, kg: unknown) =>
    Number(kg) === Number(draft.quantityKg) && text(a.commodity) === draft.commodity && text(a.destination).toLowerCase().startsWith(city)
  const found: Partial<Record<string, string>> = {}
  for (const turn of [...turns].reverse()) {
    for (const step of [...turn.steps].reverse()) {
      const a = step.args
      if (step.status !== "done" || !a) continue
      if (!found[core.LOGISTICS.tool] && step.site === LOGISTICS_HOST && step.tool === "website_estimate_route_quote"
        && sameLot(a, a.weightKg) && text(a.shipDate) === draft.shipDate) {
        found[core.LOGISTICS.tool] = core.estimateLink({ city: text(a.destination), commodity: text(a.commodity), weightKg: Number(a.weightKg), shipDate: text(a.shipDate), handling: list(a.handling) })
      }
      if (!found[core.BUYERS.tool] && step.site === BUYERS_HOST && sameLot(a, a.quantityKg)) {
        if (step.tool === "website_draft_rfq" && text(a.shipDate) === draft.shipDate) {
          found[core.BUYERS.tool] = core.buyersLink({ city: text(a.destination), commodity: text(a.commodity), quantityKg: Number(a.quantityKg), shipDate: text(a.shipDate), handling: list(a.handling), buyerId: text(a.buyerId) })
        } else if (step.tool === "website_search_buyers") {
          found[core.BUYERS.tool] = core.buyersLink({ city: text(a.destination), commodity: text(a.commodity), quantityKg: Number(a.quantityKg), shipDate: draft.shipDate, handling: draft.handling })
        }
      }
      if (!found[core.TRADEREADY.tool] && step.site === TRADEREADY_HOST && step.tool === "website_assess_readiness" && sameLot(a, a.quantityKg)) {
        found[core.TRADEREADY.tool] = core.tradereadyLink({ city: text(a.destination), commodity: text(a.commodity), quantityKg: Number(a.quantityKg), shipDate: text(a.shipDate) || draft.shipDate })
      }
    }
  }
  return found
}
