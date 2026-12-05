import { useEffect, useRef, useState } from "react"

import { useIsDark } from "@tradebridge/ui/agent/theme"

import { core } from "@/lib/core"

const PARTNER_ORIGIN = new URL(core.LOGISTICS.site).origin

/**
 * TradeBridge Logistics' own estimate card, rendered by its own page (?view=card) from the exact arguments its agent
 * ran with. This page shows the partner's card; it never works out or restates a price itself.
 */
export function PartnerEstimate({ args }: { args: Record<string, unknown> }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = useState(560)
  const dark = useIsDark()
  const text = (v: unknown) => (typeof v === "string" ? v : "")
  const handling = Array.isArray(args.handling) ? args.handling.map(String) : []
  const src = `${core.estimateLink({ city: text(args.destination), commodity: text(args.commodity), weightKg: Number(args.weightKg), shipDate: text(args.shipDate), handling })}&view=card&theme=${dark ? "dark" : "light"}`

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      // Only the partner's frame may size it, and only with a number.
      if (e.origin !== PARTNER_ORIGIN || e.source !== frame.current?.contentWindow) return
      const { type, height: h } = (e.data ?? {}) as { type?: string; height?: unknown }
      if (type === "tradebridge:card-height" && typeof h === "number" && h > 0) setHeight(Math.min(Math.ceil(h), 4000))
    }
    window.addEventListener("message", onMessage)
    return () => window.removeEventListener("message", onMessage)
  }, [])

  return (
    <iframe
      ref={frame}
      src={src}
      title={`${core.LOGISTICS.name} estimate`}
      style={{ height }}
      className="w-full rounded-xl border-0 bg-transparent"
      loading="lazy"
      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
    />
  )
}
