import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

import { contentSecurityPolicy } from "../../packages/ui/build/csp.mjs"

// public/ holds the agent artifacts (runtime, manifest, network, bridge, site actions).
// Vite copies it into dist/ unchanged, so their URLs stay stable and unhashed.
export default defineConfig({
  plugins: [react(), tailwindcss(), contentSecurityPolicy(import.meta.dirname)],
  server: { port: 5175, strictPort: true },
  resolve: { alias: { "@": resolve(import.meta.dirname, "./src") } },
})
