import { useSyncExternalStore } from "react"

/** The visitor's colour theme. "system" follows the device. Tokens and the runtime's --ns-* colours both read `.dark`. */
export type ThemeChoice = "light" | "dark" | "system"

const KEY = "tradebridge-theme"
const media = window.matchMedia("(prefers-color-scheme: dark)")
const listeners = new Set<() => void>()

export function getTheme(): ThemeChoice {
  try {
    const saved = localStorage.getItem(KEY)
    return saved === "light" || saved === "dark" ? saved : "system"
  } catch {
    return "system" // storage blocked (private mode, embedded browsers)
  }
}

export const isDark = () => getTheme() === "dark" || (getTheme() === "system" && media.matches)

function apply() {
  document.documentElement.classList.toggle("dark", isDark())
  listeners.forEach((listener) => listener())
}

export function setTheme(choice: ThemeChoice) {
  try {
    if (choice === "system") localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, choice)
  } catch {
    // Not saved, but this page still switches.
  }
  apply()
}

/** Call once before the first render so the page never flashes the wrong theme. */
export function startTheme() {
  apply()
  media.addEventListener("change", apply)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useTheme = () => useSyncExternalStore(subscribe, getTheme)
export const useIsDark = () => useSyncExternalStore(subscribe, isDark)
