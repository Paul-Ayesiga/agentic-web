import { useSyncExternalStore } from "react"

// How much the assistant asks before it contacts a partner site. It applies only to the runtime's network consent
// card (agent-runtime.ts). Writes and irreversible actions go through the runtime's own confirmation and always ask.

export type ConsentMode = "manual" | "once" | "autopilot"

const KEY = "tradebridge-consent-mode"
const CHANGED = "tradebridge:consent-mode"
const MODES: readonly ConsentMode[] = ["manual", "once", "autopilot"]

export function getConsentMode(): ConsentMode {
  try {
    const saved = localStorage.getItem(KEY) as ConsentMode | null
    return saved && MODES.includes(saved) ? saved : "manual"
  } catch {
    return "manual" // storage blocked: ask every time
  }
}

export function setConsentMode(mode: ConsentMode) {
  try { localStorage.setItem(KEY, mode) } catch { /* the choice lasts until reload */ }
  window.dispatchEvent(new Event(CHANGED))
}

function subscribe(listener: () => void) {
  window.addEventListener(CHANGED, listener)
  window.addEventListener("storage", listener)
  return () => {
    window.removeEventListener(CHANGED, listener)
    window.removeEventListener("storage", listener)
  }
}

export const useConsentMode = () => useSyncExternalStore(subscribe, getConsentMode)
