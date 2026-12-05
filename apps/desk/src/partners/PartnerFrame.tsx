import { useEffect, useRef, useState } from "react"

import { CARD_HEIGHT, CARD_RESULT } from "@tradebridge/ui/agent/embed-card"

import { dossier } from "@/lib/core"

/**
 * A partner site's own result card, rendered by its own page (?view=card) from the exact arguments its agent ran
 * with. This page shows the partner's card; it never works out or restates a price, a match or a draft itself.
 * Only the partner's frame may size it, and only with a number. The result it shows goes to the Trade Dossier, which
 * checks its shape (dossier-core.js). It loads at once, even in a hidden tab, so the Dossier gets it.
 */
export function PartnerFrame({ src, title, partnerId }: { src: string; title: string; partnerId: string }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = useState(560)
  const origin = new URL(src).origin

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== origin || e.source !== frame.current?.contentWindow) return
      const { type, height: h, result } = (e.data ?? {}) as { type?: string; height?: unknown; result?: unknown }
      if (type === CARD_HEIGHT && typeof h === "number" && h > 0) setHeight(Math.min(Math.ceil(h), 4000))
      if (type === CARD_RESULT) {
        const kept = dossier.acceptPartnerResult(partnerId, result)
        if (!kept.ok) console.warn(kept.reason)
      }
    }
    window.addEventListener("message", onMessage)
    return () => window.removeEventListener("message", onMessage)
  }, [origin, partnerId])

  return (
    <iframe
      ref={frame}
      src={src}
      title={title}
      style={{ height }}
      className="w-full rounded-xl border-0 bg-transparent"
      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
    />
  )
}
