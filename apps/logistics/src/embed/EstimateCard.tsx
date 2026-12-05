import { ArrowUpRightIcon } from "lucide-react"
import { useMemo, useRef } from "react"

import { useEmbedCard } from "@tradebridge/ui/agent/embed-card"
import { buttonVariants } from "@tradebridge/ui/components/button"
import { cn } from "@tradebridge/ui/lib/utils"

import { linkedEstimate } from "@/estimate/useShipment"
import { GenUIView } from "@/genui/registry"

/**
 * ?view=card: only this site's estimate card for the shipment in the link, for a partner page to embed. The card
 * is worked out here, by this site's own rules, so the embedding site shows this site's numbers and never its own.
 * No assistant runs in this view.
 */
export function EstimateCard() {
  const root = useRef<HTMLDivElement>(null)
  const estimate = useMemo(() => linkedEstimate(), [])
  const full = new URL(location.href)
  full.searchParams.delete("view")
  full.searchParams.delete("theme")

  // Its height, and the result it shows, go only to the page that embeds it, for its Trade Dossier.
  useEmbedCard(root, estimate)

  return (
    <div ref={root} className="flex flex-col gap-3 p-px">
      <GenUIView type="shipment_quote_compact" data={estimate} />
      <a href={full.href} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline" }), "self-start")}>
        Change it on TradeBridge Logistics <ArrowUpRightIcon aria-hidden />
      </a>
    </div>
  )
}
