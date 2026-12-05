import { ArrowUpRightIcon } from "lucide-react"
import { useEffect, useRef } from "react"

import { buttonVariants } from "@tradebridge/ui/components/button"
import { cn } from "@tradebridge/ui/lib/utils"

import { linkedEstimate } from "@/estimate/useShipment"
import { GenUIView } from "@/genui/registry"

/** The message the card sends its embedding page: its height, nothing else. */
const HEIGHT_MESSAGE = "tradebridge:card-height"

/**
 * ?view=card: only this site's estimate card for the shipment in the link, for a partner page to embed. The card
 * is worked out here, by this site's own rules, so the embedding site shows this site's numbers and never its own.
 * No assistant runs in this view.
 */
export function EstimateCard() {
  const root = useRef<HTMLDivElement>(null)
  const estimate = linkedEstimate()
  const full = new URL(location.href)
  full.searchParams.delete("view")
  full.searchParams.delete("theme")

  useEffect(() => {
    // Only the page that embeds this one hears its height: its origin, from the referrer.
    const parentOrigin = document.referrer ? new URL(document.referrer).origin : null
    if (!root.current || !parentOrigin || window.parent === window) return
    const post = () => window.parent.postMessage({ type: HEIGHT_MESSAGE, height: Math.ceil(root.current!.getBoundingClientRect().height) }, parentOrigin)
    const observer = new ResizeObserver(post)
    observer.observe(root.current)
    post()
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={root} className="flex flex-col gap-3 p-px">
      <GenUIView type="shipment_quote_compact" data={estimate} />
      <a href={full.href} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline" }), "self-start")}>
        Change it on TradeBridge Logistics <ArrowUpRightIcon aria-hidden />
      </a>
    </div>
  )
}
