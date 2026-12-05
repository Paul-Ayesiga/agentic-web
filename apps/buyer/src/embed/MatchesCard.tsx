import { ArrowUpRightIcon } from "lucide-react"
import { useMemo, useRef } from "react"

import { useEmbedCard } from "@tradebridge/ui/agent/embed-card"
import { buttonVariants } from "@tradebridge/ui/components/button"
import { cn } from "@tradebridge/ui/lib/utils"

import { Results } from "@/genui/Results"
import { linkedResults } from "@/search/useSearch"

/**
 * ?view=card: only this site's matches, and the draft when the link names a buyer, for a partner page to embed.
 * Both are worked out here, by this site's own rules, so the embedding site shows this site's results and never
 * its own. No assistant runs in this view.
 */
export function MatchesCard() {
  const root = useRef<HTMLDivElement>(null)
  const results = useMemo(() => linkedResults(), [])
  const { search, draft } = results
  const full = new URL(location.href)
  full.searchParams.delete("view")
  full.searchParams.delete("theme")

  // Its height, and the result it shows, go only to the page that embeds it, for its Trade Dossier.
  useEmbedCard(root, results)

  return (
    <div ref={root} className="flex flex-col gap-3 p-px">
      <Results search={search} draft={draft} compact />
      <a href={full.href} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline" }), "self-start")}>
        Open on TradeBridge Buyer Exchange <ArrowUpRightIcon aria-hidden />
      </a>
    </div>
  )
}
