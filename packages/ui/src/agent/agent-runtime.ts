import { useEffect, useState } from "react"

import { getConsentMode, type ConsentMode } from "./consent-mode"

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
export type ConsentDetail = {
  id: number
  phase: "asked" | "answered"
  info: ConsentInfo
  decision?: Consent
  /** Set when the visitor's consent mode answered instead of a card. */
  auto?: Exclude<ConsentMode, "manual">
}
let consentSeq = 0
const announce = (detail: ConsentDetail) => window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail }))

// Partner hosts the visitor allowed in this page's life, for "Ask once per site".
const allowedOnce = new Set<string>()

/** A visible line in the chat for a partner call the consent mode allowed without a card. Text only, never HTML. */
function noteAutoConsent(info: ConsentInfo, mode: "once" | "autopilot") {
  const msgs = document.querySelector("#agent-app #ns-msgs")
  if (!msgs) return
  const note = document.createElement("div")
  note.className = "ns-msg bot tb-auto-note"
  const lead = document.createElement("strong")
  lead.textContent = mode === "autopilot" ? "Autopilot" : "Allowed earlier"
  const label = info.peerLabel ?? info.peerOrigin ?? "a partner site"
  note.append(lead, ` · sent to ${label}: “${(info.requestText ?? "").slice(0, 140)}”`)
  msgs.append(note)
  msgs.scrollTop = msgs.scrollHeight
}

// One boot per page. StrictMode runs effects twice in development; the runtime must not mount twice.
let booting: Promise<Booted> | null = null
let runtimeBase: string | null = null

/** A module of the official runtime, from the same folder the page booted it from. */
export const runtimeModule = (name: string) =>
  runtimeBase ? import(/* @vite-ignore */ new URL(`runtime/${name}`, runtimeBase).href) : Promise.reject(new Error("Runtime not booted."))

function bootRuntime(siteBase: string): Promise<Booted> {
  runtimeBase ??= siteBase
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
            const mode = getConsentMode()
            const host = asked.peerOrigin ?? ""
            // Only partner network calls. After any yes, the runtime still checks the host against allowed_peers before
            // it fetches anything, so an unlisted site fails closed. Writes and irreversible actions go through the
            // runtime's own confirmation, which no mode skips.
            const auto = asked.kind === "network" && host && (mode === "autopilot" || (mode === "once" && allowedOnce.has(host)))
              ? (mode as Exclude<ConsentMode, "manual">) : null
            if (auto) {
              announce({ id, phase: "asked", info: asked, auto })
              noteAutoConsent(asked, auto)
              announce({ id, phase: "answered", info: asked, decision: "allow", auto })
              return "allow" as const
            }
            announce({ id, phase: "asked", info: asked })
            const answer = defaultConsent(info)
            focusConsentCard()
            const decision = await answer
            if (host && (decision === "allow" || decision === "always")) allowedOnce.add(host)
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
