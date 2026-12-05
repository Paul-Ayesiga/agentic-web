import { BotIcon, XIcon } from "lucide-react"
import { useEffect, useRef } from "react"

import { Button } from "@tradebridge/ui/components/button"
import { cn } from "@tradebridge/ui/lib/utils"

import { AgentMount } from "./AgentMount"

export const ASSISTANT_ID = "assistant"

/**
 * The official runtime's chat, in a sheet at the right edge: full screen on phones, 448px wide from sm (the page makes
 * room for it from lg). Closed, it is hidden, not unmounted, so the runtime and the conversation stay.
 */
export function AssistantPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (!open) return
    headingRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onClose])

  return (
    <aside
      id={ASSISTANT_ID}
      aria-labelledby="assistant-heading"
      className={cn(
        "fixed inset-y-0 right-0 z-50 w-full min-w-0 flex-col gap-4 overflow-y-auto bg-background p-4 sm:w-md sm:border-l sm:p-6 sm:shadow-sheet",
        open ? "flex" : "hidden",
      )}
    >
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground" aria-hidden>
          <BotIcon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="assistant-heading" ref={headingRef} tabIndex={-1} className="font-heading text-xl font-bold focus-visible:outline-none">
            Ask the assistant
          </h2>
          <p className="text-sm text-muted-foreground">Tell it about your shipment in your own words. It fills in the form and works out the estimate for you.</p>
        </div>
        <Button variant="ghost" size="icon-sm" aria-label="Close the assistant" onClick={onClose}>
          <XIcon />
        </Button>
      </div>
      <p className="rounded-lg bg-muted px-4 py-3 text-sm">
        Try: <span className="italic">“I want to send 20 bags of green coffee to Nairobi next Monday.”</span>
      </p>
      <p className="text-xs text-muted-foreground">
        Your messages go to the AI provider you choose in AI model settings. The assistant can't book transport, take payments or clear customs.
      </p>
      <AgentMount />
    </aside>
  )
}
