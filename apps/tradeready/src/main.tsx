import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import { startTheme } from "@tradebridge/ui/agent/theme"

import "./index.css"
import { App } from "./App"
import { ChecklistCard } from "./embed/ChecklistCard"

const params = new URLSearchParams(location.search)
const card = params.get("view") === "card"

if (card) {
  // Embedded in a partner page: its theme comes in the link, and the page around the card shows through.
  document.documentElement.classList.toggle("dark", params.get("theme") === "dark")
  document.documentElement.style.background = document.body.style.background = "transparent"
} else {
  // Light, dark or the device's choice; the design tokens and the runtime's --ns-* colours both read .dark.
  startTheme()
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {card ? <ChecklistCard /> : <App />}
  </StrictMode>,
)
