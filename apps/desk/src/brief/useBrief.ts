import { useEffect, useState, useSyncExternalStore } from "react"

import { core, RESULT_EVENT } from "@/lib/core"

/** The brief's raw fields, as the form holds them; quantityKg is "" while the visitor clears it. */
export type Draft = {
  destination: string
  commodity: string
  quantityKg: number | ""
  shipDate: string
  handling: string[]
  declaredValueMinor: number | null
  /** USD, UGX or KES; USD when missing (briefs saved before it existed). */
  declaredValueCurrency?: string
}

const subscribe = (onChange: () => void) => {
  window.addEventListener(core.BRIEF_EVENT, onChange)
  return () => window.removeEventListener(core.BRIEF_EVENT, onChange)
}
const snapshot = () => core.currentDraft() as Draft

/**
 * The trade brief, shared with the agent's actions through desk-core.js. A brief the assistant checked with
 * validate_trade_brief fills the form, as the visitor's own edit would; `source` says which one made it.
 */
export function useBrief() {
  const draft = useSyncExternalStore(subscribe, snapshot)
  const [source, setSource] = useState<"visitor" | "assistant">("visitor")

  useEffect(() => {
    const onResult = (e: Event) => {
      const { action, arguments: args, result } = (e as CustomEvent<{ action: string; arguments: Partial<Draft>; result: { ok?: boolean } }>).detail
      if (action !== "validate_trade_brief" || !result.ok) return
      core.saveDraft({
        destination: String(args.destination),
        commodity: String(args.commodity),
        quantityKg: Number(args.quantityKg),
        shipDate: String(args.shipDate),
        handling: Array.isArray(args.handling) ? args.handling.map(String) : [],
        declaredValueMinor: typeof args.declaredValueMinor === "number" ? args.declaredValueMinor : null,
        declaredValueCurrency: typeof args.declaredValueCurrency === "string" ? args.declaredValueCurrency : "USD",
      })
      setSource("assistant")
    }
    window.addEventListener(RESULT_EVENT, onResult)
    return () => window.removeEventListener(RESULT_EVENT, onResult)
  }, [])

  const update = (changes: Partial<Draft>) => {
    core.saveDraft({ ...draft, ...changes })
    setSource("visitor")
  }
  const reset = () => {
    core.saveDraft(core.exampleBrief())
    setSource("visitor")
  }

  return { draft, checked: core.validateBrief(draft), source, update, reset }
}
