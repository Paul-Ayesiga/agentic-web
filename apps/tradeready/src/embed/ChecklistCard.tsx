import { ArrowUpRightIcon } from "lucide-react"
import { useMemo, useRef } from "react"

import { useEmbedCard } from "@tradebridge/ui/agent/embed-card"
import { buttonVariants } from "@tradebridge/ui/components/button"
import { cn } from "@tradebridge/ui/lib/utils"

import { linkedChecklist } from "@/check/useChecklist"
import { ChecklistResult } from "@/genui/Checklist"

/**
 * ?view=card: only this site's checklist for the shipment in the link, for a partner page to embed. It is worked out
 * here, by this site's own rules and sources, with no answers, so the embedding site never states a requirement
 * itself. No assistant runs in this view.
 */
export function ChecklistCard() {
  const root = useRef<HTMLDivElement>(null)
  const result = useMemo(() => linkedChecklist(), [])
  const full = new URL(location.href)
  full.searchParams.delete("view")
  full.searchParams.delete("theme")

  // Its height, and the result it shows, go only to the page that embeds it, for its Trade Dossier.
  useEmbedCard(root, result)

  return (
    <div ref={root} className="flex flex-col gap-3 p-px">
      <ChecklistResult result={result} compact />
      <a href={full.href} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline" }), "self-start")}>
        Answer the questions on TradeBridge TradeReady <ArrowUpRightIcon aria-hidden />
      </a>
    </div>
  )
}
