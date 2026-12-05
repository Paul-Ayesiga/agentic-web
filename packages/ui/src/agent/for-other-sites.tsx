import { ChevronDownIcon } from "lucide-react"
import type { ReactNode } from "react"

const ID = "for-other-sites"

/** Opens the panel and brings the agent requests into view: when a link carries another site's exchange here. */
export const showAgentRequests = () => {
  document.getElementById(ID)?.setAttribute("open", "")
  requestAnimationFrame(() => document.getElementById("agent-requests")?.scrollIntoView({ block: "start" }))
}

/**
 * What a seller does not need to read, folded into one panel at the foot of a page: requests from other sites'
 * agents, this site's assistant log and the agent network address. A carried exchange opens it (showAgentRequests).
 */
export function ForOtherSites({ children }: { children: ReactNode }) {
  return (
    <details id={ID} className="group rounded-2xl border bg-card">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-5 py-4 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
        <span className="flex flex-col gap-0.5">
          <span className="font-semibold">For other websites and developers</span>
          <span className="text-sm text-muted-foreground">How this site's assistant works with other sites' assistants, and what it did.</span>
        </span>
        <ChevronDownIcon aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="flex flex-col gap-8 border-t p-5 sm:p-6">{children}</div>
    </details>
  )
}
