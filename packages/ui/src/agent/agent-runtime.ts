import { useEffect, useState } from "react"

// React port of the skill's templates/site.js. It boots the official runtime, unchanged, in #agent-app, which must
// already hold the runtime's slots (header, chat, agents, settings). The runtime owns everything inside the slots.

export type Consent = "allow" | "always" | "decline"
export type Engine = {
  mockLLM?: boolean
  byokKey?: string
  onConsent: ((info: unknown) => Promise<Consent | undefined>) | null
}
/** The runtime's trace: an EventTarget that emits "event" with every span start, end and note of a turn. */
export type Trace = EventTarget
export type Booted = { engine: Engine; trace: Trace }

/** What the runtime's consent card asks: kind "network" for a partner site, "mcp" for a tool server. */
export type ConsentInfo = { kind?: string; phase?: string; peerLabel?: string; peerOrigin?: string; requestText?: string }
/** Sent on window when the consent card appears ("asked") and when the visitor answers ("answered"). The runtime's
 * trace records only a decline, so the page's activity view learns of an allowed call from this. */
export const CONSENT_EVENT = "tradebridge:consent"
export type ConsentDetail = { id: number; phase: "asked" | "answered"; info: ConsentInfo; decision?: Consent }
let consentSeq = 0
const announce = (detail: ConsentDetail) => window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail }))

// One boot per page. StrictMode runs effects twice in development; the runtime must not mount twice.
let booting: Promise<Booted> | null = null

function bootRuntime(siteBase: string): Promise<Booted> {
  booting ??= import(/* @vite-ignore */ new URL("runtime/index.js", siteBase).href).then(({ boot }) =>
    boot("#agent-app", {
      originUrl: siteBase,
      sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
    }),
  )
  return booting
}

/** The booted runtime, once useAgentRuntime has started it. */
export const bootedRuntime = () => booting

/** Put focus back in the chat input when the consent card left it on the page body. */
function keepFocusInChat() {
  if (document.activeElement === document.body || document.activeElement === null) {
    document.querySelector<HTMLElement>("#ns-input")?.focus()
  }
}

/** Name the newest consent card for screen readers and focus its title (as site.js does). */
function focusConsentCard() {
  const cards = document.querySelectorAll("#ns-msgs .ns-consent")
  const card = cards[cards.length - 1]
  const title = card?.querySelector<HTMLElement>(".ns-consent-title")
  if (!card || !title) return
  // The card's shield (agent.css) replaces the title's leading emoji. Only text changes; the runtime's buttons stay.
  const first = title.firstChild
  if (first?.nodeType === Node.TEXT_NODE) first.textContent = (first.textContent ?? "").replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, "")
  card.setAttribute("role", "group")
  card.setAttribute("aria-label", title.textContent ?? "")
  // A visitor typing in the page's own form keeps focus, and their keystrokes.
  const active = document.activeElement
  if (active && active !== document.body && !active.closest("#agent-app")) return
  title.tabIndex = -1
  title.focus()
}

export type RuntimeStatus = "loading" | "ready" | "failed"

/** Boots the runtime once #agent-app is in the page. The page must keep working when it fails. */
export function useAgentRuntime(siteBase: string, onBoot?: (booted: Booted) => void): RuntimeStatus {
  const [status, setStatus] = useState<RuntimeStatus>("loading")

  useEffect(() => {
    let live = true
    bootRuntime(siteBase).then(
      (booted) => {
        if (!live) return
        const { engine } = booted
        const defaultConsent = engine.onConsent
        if (defaultConsent && !(defaultConsent as { wrapped?: boolean }).wrapped) {
          const consent = async (info: unknown) => {
            const id = ++consentSeq
            const asked = (info ?? {}) as ConsentInfo
            announce({ id, phase: "asked", info: asked })
            const answer = defaultConsent(info)
            focusConsentCard()
            const decision = await answer
            announce({ id, phase: "answered", info: asked, decision })
            keepFocusInChat()
            return decision
          }
          engine.onConsent = Object.assign(consent, { wrapped: true })
        }
        onBoot?.(booted)
        setStatus("ready")
      },
      (error) => {
        console.error("Assistant startup failed", error)
        if (live) setStatus("failed")
      },
    )
    return () => { live = false }
  }, [siteBase, onBoot])

  return status
}
