import { MessageCircleIcon } from "lucide-react"
import { useSyncExternalStore } from "react"

import { Button } from "@tradebridge/ui/components/button"

export const SUGGESTIONS = [
  "I want to send 20 bags of green coffee to Nairobi next Monday.",
  "What is the cheapest way to send 1 tonne of roasted coffee to Mombasa?",
  "What can you not do for me?",
]

type ChatState = "missing" | "busy" | "idle"

// shortcut: the runtime has no API to send a message, so a suggestion fills the runtime's own input and presses its
// Send button. If a runtime update renames them, chatState() says "missing" and the suggestions hide.
function chatParts() {
  const root = document.getElementById("agent-app")
  return {
    root,
    input: root?.querySelector<HTMLInputElement>("#ns-input") ?? null,
    send: root?.querySelector<HTMLButtonElement>("#ns-send") ?? null,
    bar: root?.querySelector<HTMLElement>(".ns-inputbar") ?? null,
  }
}

export function chatState(): ChatState {
  const { input, send, bar } = chatParts()
  if (!input || !send) return "missing"
  // A message sent during a turn would steer that turn, so suggestions wait until it ends.
  return send.disabled || input.disabled || bar?.dataset.turnActive === "true" ? "busy" : "idle"
}

export function askAssistant(text: string) {
  const { input, send } = chatParts()
  if (chatState() !== "idle" || !input || !send) return false
  input.value = text
  send.click()
  return true
}

// The runtime boots after the first render, so this watches #agent-app for its chat appearing and turns starting.
function subscribe(onChange: () => void) {
  const root = document.getElementById("agent-app")
  if (!root) return () => {}
  const observer = new MutationObserver(onChange)
  observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["disabled", "data-turn-active"] })
  return () => observer.disconnect()
}

/** Tappable first questions, so a vendor can start without typing. They go into the official runtime's chat. */
export function StarterSuggestions() {
  const state = useSyncExternalStore(subscribe, chatState)

  if (state === "missing") return null
  return (
    <section aria-labelledby="starter-heading" className="flex flex-col gap-2">
      <h3 id="starter-heading" className="text-sm font-semibold">Tap a question to start</h3>
      <ul className="flex flex-col gap-2">
        {SUGGESTIONS.map((text) => (
          <li key={text}>
            <Button variant="outline" disabled={state === "busy"} onClick={() => askAssistant(text)}
              className="h-auto min-h-11 w-full justify-start gap-3 py-2 text-left text-sm whitespace-normal">
              <MessageCircleIcon aria-hidden className="text-muted-foreground" />
              {text}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
