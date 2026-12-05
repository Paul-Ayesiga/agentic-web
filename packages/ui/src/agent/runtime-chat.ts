import { useSyncExternalStore } from "react"

// The official runtime owns the chat inside #agent-app and has no API for a page to send a message, start a new chat or
// read its connection state. This file reads and drives the runtime's own elements instead, never changing the runtime.
// shortcut: depends on the runtime's element ids and classes (#ns-input, #ns-send, #ns-newchat, #ns-msgs, .ns-llmbadge).
// If a runtime update renames them, state() reports "missing" and the page hides what depends on them.

export type Connection = "loading" | "needs-key" | "error" | "ready"
export type ChatSnapshot = {
  /** missing: the runtime's chat is not there; busy: a turn is running; idle: a message can be sent. */
  chat: "missing" | "busy" | "idle"
  /** The visitor has sent something, so the chat shows messages instead of the welcome. */
  started: boolean
  connection: Connection
  /** What the runtime's badge says once a model answered, for example "real LLM (claude-haiku-4-5)". */
  connectionText: string
  /** A consent card is waiting for the visitor's answer. */
  waiting: boolean
  /** The runtime's one-line status while a turn runs, such as "Contacting TradeBridge Logistics…". */
  statusText: string
}

const q = <T extends Element>(selector: string) => document.querySelector<T>(`#agent-app ${selector}`)

let last: ChatSnapshot = { chat: "missing", started: false, connection: "loading", connectionText: "", waiting: false, statusText: "" }

function read(): ChatSnapshot {
  const input = q<HTMLInputElement>("#ns-input")
  const send = q<HTMLButtonElement>("#ns-send")
  const msgs = q<HTMLElement>("#ns-msgs")
  const badge = q<HTMLElement>(".ns-llmbadge")
  const chat = !input || !send ? "missing" : send.disabled || input.disabled || q<HTMLElement>(".ns-inputbar")?.dataset.turnActive === "true" ? "busy" : "idle"
  // The first child is the runtime's welcome message; anything after it is the conversation.
  const started = (msgs?.childElementCount ?? 0) > 1
  const connection: Connection = !badge ? "loading"
    : badge.classList.contains("error") ? (/key required/i.test(badge.textContent ?? "") ? "needs-key" : "error")
    : "ready"
  const connectionText = badge?.classList.contains("real") ? (badge.textContent ?? "").replace(/^●\s*/, "") : ""
  const waiting = !!q(".ns-consent-actions")
  const statusText = (q<HTMLElement>(".ns-turn-status-text")?.textContent ?? "").trim()
  const next = { chat, started, connection, connectionText, waiting, statusText } as const
  // useSyncExternalStore needs the same object while nothing changed.
  if (JSON.stringify(next) !== JSON.stringify(last)) last = next
  return last
}

function subscribe(onChange: () => void) {
  const root = document.getElementById("agent-app")
  if (!root) return () => {}
  const observer = new MutationObserver(onChange)
  observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["disabled", "data-turn-active", "class"] })
  return () => observer.disconnect()
}

export const useRuntimeChat = () => useSyncExternalStore(subscribe, read)

/** Send a message through the runtime's own input and Send button. False when the chat is not ready for one. */
export function askAssistant(text: string) {
  const input = q<HTMLInputElement>("#ns-input")
  const send = q<HTMLButtonElement>("#ns-send")
  if (read().chat !== "idle" || !input || !send) return false
  input.value = text
  send.click()
  return true
}

/** Press the runtime's own New chat button, which clears the conversation and the model's history. */
export function newChat() {
  q<HTMLButtonElement>("#ns-newchat")?.click()
}
