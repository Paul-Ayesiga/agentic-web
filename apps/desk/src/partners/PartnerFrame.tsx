import { useEffect, useRef, useState } from "react"

/**
 * A partner site's own result card, rendered by its own page (?view=card) from the exact arguments its agent ran
 * with. This page shows the partner's card; it never works out or restates a price, a match or a draft itself.
 * Only the partner's frame may size it, and only with a number.
 */
export function PartnerFrame({ src, title }: { src: string; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = useState(560)
  const origin = new URL(src).origin

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== origin || e.source !== frame.current?.contentWindow) return
      const { type, height: h } = (e.data ?? {}) as { type?: string; height?: unknown }
      if (type === "tradebridge:card-height" && typeof h === "number" && h > 0) setHeight(Math.min(Math.ceil(h), 4000))
    }
    window.addEventListener("message", onMessage)
    return () => window.removeEventListener("message", onMessage)
  }, [origin])

  return (
    <iframe
      ref={frame}
      src={src}
      title={title}
      style={{ height }}
      className="w-full rounded-xl border-0 bg-transparent"
      loading="lazy"
      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
    />
  )
}
