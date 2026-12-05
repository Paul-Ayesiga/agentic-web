import { useEffect } from "react"

import { bootedRuntime, runtimeModule } from "./agent-runtime"
import { settledMarkdown } from "./settled-markdown"

// The official chat shows one status line while a turn runs and the whole answer at the end. The runtime still
// streams: every chunk of every model call is a trace "update" with streamChunk. This shows the chunks of the front
// agent's calls as they arrive, the same ones the runtime's own event stream marks for the visitor (isTopFrontMan);
// a partner's working text stays out. The runtime's final answer replaces it.

type Ev = { phase: string; kind: string; id?: string; parent?: string | null; isTopFrontMan?: boolean; streamChunk?: string }

const isAnswer = (n: Node) =>
  n instanceof HTMLElement && n.matches(".ns-msg.bot") && !n.matches(".ns-turn-status, .ns-consent, .tb-stream, .tb-auto-note")

/** Streams the front agent's answer into #ns-msgs while a turn runs. Call once, after the runtime is ready. */
export function useLiveAnswer(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    const msgs = document.querySelector<HTMLElement>("#ns-msgs")
    const booting = bootedRuntime()
    if (!msgs || !booting) return

    const bubble = document.createElement("div")
    bubble.className = "ns-msg bot tb-stream"
    bubble.setAttribute("aria-hidden", "true") // screen readers get the runtime's final answer, announced once
    const topAgents = new Set<string>()
    const topCalls = new Set<string>()
    let text = ""
    let turns = 0
    let quiet: ReturnType<typeof setTimeout> | undefined
    let frame = 0
    // The runtime's own renderer (DOM nodes only, never HTML), so the final answer looks the same when it takes over.
    let render: ((el: HTMLElement, md: string) => void) | null = null
    runtimeModule("cruse-render.js").then((m) => { render = m.renderMarkdown }, () => {})

    const draw = () => {
      frame = 0
      if (render) render(bubble, settledMarkdown(text))
      else bubble.textContent = settledMarkdown(text).replaceAll("**", "")
      msgs.scrollTop = msgs.scrollHeight
    }
    const show = () => {
      if (text && !bubble.isConnected) msgs.append(bubble)
      if (!text) {
        bubble.remove()
        bubble.replaceChildren()
        return
      }
      frame ||= requestAnimationFrame(draw)
    }
    const reset = () => {
      text = ""
      bubble.dataset.live = "false"
      show()
    }

    const onEvent = (e: Event) => {
      const ev = (e as CustomEvent<Ev>).detail
      if (ev.kind === "run" && ev.phase === "start") {
        turns += 1
        topAgents.clear()
        topCalls.clear()
        return reset()
      }
      if (ev.kind === "agent" && ev.phase === "start" && ev.isTopFrontMan && ev.id) topAgents.add(ev.id)
      else if (ev.kind === "model_call" && ev.phase === "start" && ev.id && ev.parent && topAgents.has(ev.parent)) {
        topCalls.add(ev.id)
        reset() // only the last call's text becomes the answer
      } else if (ev.kind === "model_call" && ev.phase === "update" && ev.streamChunk && ev.id && topCalls.has(ev.id)) {
        text += ev.streamChunk
        show()
        // The caret shows only while text is arriving, not while a tool or the consent card holds the turn.
        bubble.dataset.live = "true"
        clearTimeout(quiet)
        quiet = setTimeout(() => { bubble.dataset.live = "false" }, 700)
      } else if (ev.kind === "run" && ev.phase === "end") {
        // Fallback for a turn that ends without an answer bubble, such as an error.
        const turn = turns
        setTimeout(() => { if (turn === turns) reset() }, 1500)
      }
    }

    // The runtime's answer bubble takes over from the streamed text.
    const observer = new MutationObserver((records) => {
      if (records.some((r) => [...r.addedNodes].some(isAnswer))) reset()
    })
    observer.observe(msgs, { childList: true })

    let trace: EventTarget | null = null
    let live = true
    booting.then(({ trace: t }) => {
      if (!live) return
      trace = t
      trace.addEventListener("event", onEvent)
    }, () => {})
    return () => {
      live = false
      trace?.removeEventListener("event", onEvent)
      observer.disconnect()
      clearTimeout(quiet)
      cancelAnimationFrame(frame)
      bubble.remove()
    }
  }, [enabled])
}
