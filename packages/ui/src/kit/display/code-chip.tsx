import { CheckIcon, CopyIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { Button } from "../../components/button"
import { cn } from "../../lib/utils"

/** A secret with only its first and last characters showing: "sk_live_••••••a9f2". */
export function maskCode(code: string, start = 8, end = 4) {
  if (code.length <= start + end) return "•".repeat(code.length)
  return `${code.slice(0, start)}${"•".repeat(6)}${code.slice(-end)}`
}

/**
 * An id or key someone reads aloud or pastes elsewhere, as a mono chip with a copy button. The
 * copy is best-effort: the clipboard is refused on plain http and in some embedded browsers, and then the chip says
 * so instead of pretending. A masked secret still copies in full.
 */
export function CodeChip({
  code,
  what = "code",
  mask = false,
  className,
}: {
  code: string
  /** Names the code for screen readers: "API key id". */
  what?: string
  /** Show only the first and last characters, for secrets. `true` keeps 8 and 4. */
  mask?: boolean | { start: number; end: number }
  className?: string
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle")
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setState("copied")
    } catch {
      setState("failed")
    }
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setState("idle"), 1800)
  }

  const shown = mask ? (mask === true ? maskCode(code) : maskCode(code, mask.start, mask.end)) : code
  return (
    <span className={cn("inline-flex max-w-full min-w-0 items-center gap-1 rounded-lg border bg-muted pl-2", className)}>
      <code className="min-w-0 truncate font-mono text-xs font-medium" title={mask ? undefined : code}>
        {shown}
      </code>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Copy ${what}`}
        title={state === "failed" ? "Copy is blocked here: select the code instead" : "Copy"}
        onClick={copy}
      >
        {state === "copied" ? <CheckIcon aria-hidden className="text-success-foreground" /> : <CopyIcon aria-hidden />}
      </Button>
      <span
        aria-live="polite"
        className={cn(
          "text-xs font-medium empty:hidden",
          state === "copied" && "pr-2 text-success-foreground",
          state === "failed" && "pr-2 text-warning-foreground",
        )}
      >
        {state === "copied" ? "Copied" : state === "failed" ? "Copy blocked" : ""}
      </span>
    </span>
  )
}
