import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import { startTheme } from "@tradebridge/ui/agent/theme"

import "./index.css"
import { App } from "./App"

// Light, dark or the device's choice; the design tokens and the runtime's --ns-* colours both read .dark.
startTheme()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
