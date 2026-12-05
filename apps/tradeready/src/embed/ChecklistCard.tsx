import { ArrowUpRightIcon } from "lucide-react"
import { useEffect, useRef } from "react"

import { buttonVariants } from "@tradebridge/ui/components/button"
import { cn } from "@tradebridge/ui/lib/utils"

import { linkedChecklist } from "@/check/useChecklist"
import { ChecklistResult } from "@/genui/Checklist"

/** The message the card sends its embedding page: its height, nothing else. */
const HEIGHT_MESSAGE = "tradebridge:card-height"

/**
 * ?view=card: only this site's checklist for the shipment in the link, for a partner page to embed. It is worked out
 * here, by this site's own rules and sources, with no answers, so the embedding site never states a requirement
 * itself. No assistant runs in this view.
 */
export function ChecklistCard() {
  const root = useRef<HTMLDivElement>(null)
  const result = linkedChecklist()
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
      <ChecklistResult result={result} compact />
      <a href={full.href} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline" }), "self-start")}>
        Answer the questions on TradeBridge TradeReady <ArrowUpRightIcon aria-hidden />
      </a>
    </div>
  )
}
