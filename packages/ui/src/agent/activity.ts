import { useSyncExternalStore } from "react"

import { CONSENT_EVENT, type ConsentDetail, type Trace } from "./agent-runtime"

// Turns the official runtime's own trace into steps a person can follow: who was asked, which site ran what, what
// the visitor allowed, what came back. Every step comes from an event the runtime emitted or from the consent card's
// answer: nothing here is staged. The trace's fields are documented in runtime/trace.js and runtime/runner.js.

export type StepKind = "agent" | "action" | "partner" | "consent" | "fetch" | "remote" | "limit"
export type StepStatus = "running" | "done" | "error" | "waiting" | "allowed" | "declined"

export type Step = {
  id: string
  kind: StepKind
  title: string
  /** The site the step ran on, as host:port. */
  site?: string
  detail?: string
  /** The tool the agent called, such as website_get_order. */
  tool?: string
  /** The arguments a website action ran with. */
  args?: Record<string, unknown>
  status: StepStatus
  /** First characters of the result, as the runtime keeps them. */
  preview?: string
  /** For a partner step: the start of the text the partner's assistant answered ("" when it sent none). */
  answer?: string
  ms?: number
}

export type Turn = {
  id: string
  question: string
  steps: Step[]
  status: "running" | "done" | "error"
  ms?: number
  modelCalls: number
  sites: string[]
}

type TraceEvent = {
  phase: "start" | "update" | "end" | "note"
  kind: string
  id?: string
  parent?: string | null
  origin?: string
  peerOrigin?: string
  agent?: string
  tool?: string
  args?: Record<string, unknown>
  input?: string
  status?: string
  error?: string
  resultPreview?: string
  durationMs?: number
  brand?: string
  reason?: string
  decision?: string
}

/** Names for website actions and agents, per site. Unknown ones show their raw name. */
export type ActivityNames = {
  /** host:port → the site's name, such as "TradeBridge Logistics". */
  sites: Record<string, string>
  /** Agent name → how to call it, such as "TradeBridge Logistics assistant". */
  agents: Record<string, string>
  /** website_ tool name → what it did, from its arguments. */
  actions: Record<string, (args: Record<string, unknown>) => string>
  /** Partner tool name → the partner's name. */
  partners: Record<string, string>
}

export class ActivityLog {
  turns: Turn[] = []
  private steps = new Map<string, { turn: Turn; step: Step }>()
  private turnOf = new Map<string, Turn>()
  private listeners = new Set<() => void>()
  private consentSteps = new Map<number, Step>()
  private names: ActivityNames

  constructor(trace: Trace, names: ActivityNames) {
    this.names = names
    trace.addEventListener("event", (e) => this.onTrace((e as CustomEvent<TraceEvent>).detail))
    window.addEventListener(CONSENT_EVENT, (e) => this.onConsent((e as CustomEvent<ConsentDetail>).detail))
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  getSnapshot = () => this.turns

  clear() {
    this.turns = []
    this.changed()
  }

  private changed() {
    this.turns = [...this.turns] // a new array, so React sees the change
    this.listeners.forEach((l) => l())
  }

  private current() {
    return this.turns.at(-1)
  }

  private add(turn: Turn, step: Step) {
    turn.steps = [...turn.steps, step]
    if (step.site && !turn.sites.includes(step.site)) turn.sites = [...turn.sites, step.site]
    this.steps.set(step.id, { turn, step })
  }

  private update(id: string, fields: Partial<Step>) {
    const hit = this.steps.get(id)
    if (!hit) return
    const next = { ...hit.step, ...fields }
    hit.turn.steps = hit.turn.steps.map((s) => (s.id === id ? next : s))
    this.steps.set(id, { turn: hit.turn, step: next })
  }

  private possessive = (host?: string) => {
    const name = this.siteName(host)
    return name.endsWith("s") ? `${name}'` : `${name}'s`
  }

  private siteName = (host?: string) => (host && this.names.sites[host]) || host || "another site"

  private onTrace(ev: TraceEvent) {
    if (ev.kind === "run" && ev.phase === "start" && ev.id) {
      const turn: Turn = { id: ev.id, question: ev.input ?? "", steps: [], status: "running", modelCalls: 0, sites: [] }
      this.turns = [...this.turns, turn]
      this.turnOf.set(ev.id, turn)
      return this.changed()
    }
    const turn = this.current()
    if (!turn) return
    if (ev.kind === "run" && ev.phase === "end") {
      turn.status = ev.status === "error" ? "error" : "done"
      turn.ms = ev.durationMs
      return this.changed()
    }
    if (ev.kind === "model_call" && ev.phase === "start") {
      turn.modelCalls += 1
      return this.changed()
    }
    if (ev.phase === "start" && ev.id) {
      const step = this.stepFor(ev)
      if (step) {
        this.add(turn, step)
        this.changed()
      }
      return
    }
    if (ev.phase === "end" && ev.id && this.steps.has(ev.id)) {
      const preview = ev.resultPreview ?? ""
      const declined = /^The user declined/.test(preview)
      const answer = this.steps.get(ev.id)?.step.kind === "partner" ? partnerAnswer(preview) : undefined
      const failed = ev.status === "error" || /^(Error from|Skipped)/.test(preview) || /"ok":\s*false/.test(preview) || answer === ""
      this.update(ev.id, { status: declined ? "declined" : failed ? "error" : "done", ms: ev.durationMs, preview: preview || undefined, answer })
      return this.changed()
    }
    if (ev.phase === "note" && ev.kind === "composition_limit") {
      this.add(turn, { id: `limit-${turn.steps.length}`, kind: "limit", title: "Skipped a call over the runtime's limits", detail: ev.reason, site: ev.origin, status: "error" })
      return this.changed()
    }
  }

  private stepFor(ev: TraceEvent): Step | null {
    const id = ev.id!
    const site = ev.origin
    if (ev.kind === "agent" && ev.agent) {
      const name = this.names.agents[ev.agent] ?? ev.agent
      return { id, kind: "agent", title: `${name} started`, site, status: "running" }
    }
    if (ev.kind === "tool" && ev.tool) {
      if (ev.tool === "render_cruse") return null // presentation only
      const args = ev.args ?? {}
      if (ev.tool.startsWith("website_")) {
        const describe = this.names.actions[ev.tool]
        return { id, kind: "action", title: describe ? describe(args) : `Ran ${ev.tool.slice(8).replaceAll("_", " ")}`, site, tool: ev.tool, args, status: "running" }
      }
      const partner = this.names.partners[ev.tool]
      if (partner) return { id, kind: "partner", title: `Asked ${partner}`, detail: String(args.request ?? ""), site, status: "running" }
      return { id, kind: "action", title: `Used ${ev.tool}`, site, args, status: "running" }
    }
    if (ev.kind === "remote_fetch") {
      return { id, kind: "fetch", title: `Loaded ${this.possessive(ev.peerOrigin)} public agent files`, detail: "Its manifest, network and action bridge: public files, no visitor data.", site: ev.peerOrigin, status: "running" }
    }
    if (ev.kind === "remote_call") {
      return { id, kind: "remote", title: `Ran ${this.possessive(ev.peerOrigin)} agent network in this browser`, detail: "On your AI key, with only the actions that site shares with this one.", site: ev.peerOrigin, status: "running" }
    }
    return null
  }

  private onConsent(detail: ConsentDetail) {
    const turn = this.current()
    if (!turn) return
    if (detail.phase === "asked") {
      const label = detail.info.peerLabel ?? this.siteName(detail.info.peerOrigin)
      const step: Step = {
        id: `consent-${detail.id}`,
        kind: "consent",
        title: `Asked you before contacting ${label}`,
        site: detail.info.peerOrigin,
        status: "waiting",
      }
      this.consentSteps.set(detail.id, step)
      this.add(turn, step)
    } else {
      const step = this.consentSteps.get(detail.id)
      if (!step) return
      const status = detail.decision === "decline" ? "declined" : "allowed"
      const title = detail.decision === "always" ? `${step.title}: always allowed until reload` : step.title
      this.update(step.id, { status, title })
    }
    this.changed()
  }
}

/**
 * The start of a partner's text answer from the runtime's 240-character preview of {"cruse":1,"text":"…",…}.
 * "" when the partner sent no text; undefined when the preview is something else, such as an error.
 */
export function partnerAnswer(preview: string): string | undefined {
  if (!preview.startsWith("{")) return undefined
  const match = /"text":"((?:[^"\\]|\\.)*)/.exec(preview)
  if (!match) return /"text":(null|"")/.test(preview) ? "" : undefined
  // The preview may cut an escape in half; drop a trailing lone backslash before decoding.
  const raw = match[1].replace(/\\$/, "")
  try {
    return JSON.parse(`"${raw}"`) as string
  } catch {
    return raw
  }
}

export const useActivity = (log: ActivityLog | null) =>
  useSyncExternalStore(log?.subscribe ?? noSubscribe, log?.getSnapshot ?? noTurns)

const noTurns = () => EMPTY
const EMPTY: Turn[] = []
const noSubscribe = () => () => {}
