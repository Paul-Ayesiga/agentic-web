import { memo, useEffect, useState } from "react"

import { siteBase } from "@/lib/core"

// React port of the skill's templates/site.js. It boots the official runtime, unchanged,
// in #agent-app. React renders that element and its slots once and never touches them
// again: the runtime owns everything inside them.

const GREETING = "Hello! Tell me where your coffee is going, how many bags, and when. I'll work out example prices from this demo's sample rates. I can't book transport, take payments or clear customs."

type Consent = "allow" | "always" | "decline"
type Engine = {
  mockLLM?: boolean
  byokKey?: string
  onConsent: ((info: unknown) => Promise<Consent | undefined>) | null
}
type Booted = { engine: Engine }

// One boot per page. StrictMode runs effects twice in development; the runtime must not mount twice.
let booting: Promise<Booted> | null = null

function bootRuntime(): Promise<Booted> {
  booting ??= import(/* @vite-ignore */ new URL("runtime/index.js", siteBase).href).then(({ boot }) =>
    boot("#agent-app", {
      originUrl: siteBase,
      sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
    }),
  )
  return booting
}

/** Replace the runtime's general first chat message with GREETING. */
function greet() {
  const first = document.querySelector("#ns-msgs .ns-msg.bot")
  if (first) first.textContent = GREETING
}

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
  card.setAttribute("role", "group")
  card.setAttribute("aria-label", title.textContent ?? "")
  // A visitor typing in the page's own form keeps focus, and their keystrokes.
  const active = document.activeElement
  if (active && active !== document.body && !active.closest("#agent-app")) return
  title.tabIndex = -1
  title.focus()
}

/** The mount markup from templates/assistant-section.html. Memoised so React never re-renders it. */
const RuntimeSlots = memo(function RuntimeSlots() {
  return (
    <div id="agent-app">
      <div data-ns-slot="header" />
      <div className="assistant-panels">
        <div data-ns-slot="chat" />
        <div data-ns-slot="agents" />
      </div>
      <div data-ns-slot="settings" />
    </div>
  )
})

export function AgentMount() {
  const [status, setStatus] = useState("Connecting the assistant… If this message stays, the assistant could not load. You can still use the page directly.")

  useEffect(() => {
    let live = true
    bootRuntime().then(
      ({ engine }) => {
        if (!live) return
        const defaultConsent = engine.onConsent
        if (defaultConsent && !(defaultConsent as { wrapped?: boolean }).wrapped) {
          const consent = async (info: unknown) => {
            const answer = defaultConsent(info)
            focusConsentCard()
            const decision = await answer
            keepFocusInChat()
            return decision
          }
          engine.onConsent = Object.assign(consent, { wrapped: true })
        }
        // Same test as the runtime's "API key required" badge in runtime/ui.js.
        const needsKey = !engine.mockLLM && (!engine.byokKey || engine.byokKey === "demo")
        setStatus(needsKey
          ? "The assistant needs your AI provider key. Add it in AI model settings below."
          : "Assistant connected to this page.")
        if (!needsKey) greet()
      },
      (error) => {
        // The page must keep working without the assistant.
        console.error("Assistant startup failed", error)
        if (live) setStatus("The assistant could not load. You can still use the page directly.")
      },
    )
    return () => { live = false }
  }, [])

  return (
    <>
      <p id="assistant-status" role="status" className="text-sm text-muted-foreground">{status}</p>
      <RuntimeSlots />
    </>
  )
}
