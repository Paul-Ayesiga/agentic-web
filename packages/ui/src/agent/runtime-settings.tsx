import { useEffect, useReducer } from "react"
import { createPortal } from "react-dom"

import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "../components/select"

// The runtime's AI settings use a native <select> for saved setups and a free-text Model field. These dropdowns sit in
// their place, inside the runtime's settings, and write to the runtime's own fields with the events it listens for, so
// the runtime still validates and saves everything. The native fields stay in the page, hidden by agent.css.
// shortcut: depends on the runtime's ids (#ns-profile, #ns-model, #ns-model-options, #ns-router, #ns-key,
// .ns-start-actions). If they change, the dropdowns do not appear and agent.css's :has() rules stop hiding the fields.

type Option = { value: string; label: string; note?: string }

/** Models offered per provider. Exact IDs, so nothing is misspelled. A provider's own model list, when the runtime
 * could read one, is added under them. */
const CATALOG: Record<string, { name: string; models: Option[] }> = {
  anthropic: {
    name: "Anthropic",
    models: [
      { value: "claude-haiku-4-5", label: "Claude Haiku 4.5", note: "fast, low cost; the challenge's provider guide uses it" },
      { value: "claude-sonnet-4-6", label: "Claude Sonnet 4.6", note: "the runtime's default for Anthropic" },
      { value: "claude-haiku-5-5", label: "Claude Haiku 5.5", note: "fast, low cost" },
      { value: "claude-sonnet-5-5", label: "Claude Sonnet 5.5", note: "stronger at multi-step tool use" },
      { value: "claude-opus-5-5", label: "Claude Opus 5.5", note: "most capable, highest cost" },
    ],
  },
  otari: {
    name: "Otari",
    models: [{ value: "alibaba/qwen3.8-flash", label: "Qwen 3.8 Flash", note: "this site's default; works with tools on hosted Otari" }],
  },
  openrouter: { name: "OpenRouter", models: [] },
  other: { name: "Your provider", models: [] },
}

function providerOf(router: string, key: string) {
  if (/anthropic\.com/.test(router) || key.startsWith("sk-ant-")) return "anthropic"
  if (/otari/.test(router)) return "otari"
  if (/openrouter/.test(router) || key.startsWith("sk-or-")) return "openrouter"
  return "other"
}

const field = <T extends Element>(selector: string) => document.querySelector<T>(`#agent-app ${selector}`)

/** Write a value into one of the runtime's fields the way typing or picking would. */
function setField(element: HTMLInputElement | HTMLSelectElement, value: string, event: "input" | "change") {
  element.value = value
  element.dispatchEvent(new Event(event, { bubbles: true }))
}

/** A container in the runtime's settings, just before `anchor`: found again on every render, made only once. */
function spot(name: string, anchor: Element | null | undefined) {
  if (!anchor?.parentElement) return null
  let el = anchor.parentElement.querySelector<HTMLElement>(`:scope > [data-tb-spot="${name}"]`)
  if (!el) {
    el = document.createElement("div")
    el.dataset.tbSpot = name
    anchor.parentElement.insertBefore(el, anchor)
  }
  return el
}

const profileAnchor = () => field("#ns-profile")?.closest("label")
const modelAnchor = () => field(".ns-start-actions")

function ProfileSelect() {
  const select = field<HTMLSelectElement>("#ns-profile")
  if (!select) return null
  const options = [...select.options].map((o) => ({ value: o.value, label: o.textContent ?? o.value }))
  if (options.length < 2) return null // only "Custom / unsaved": nothing to pick
  return (
    <label className="tb-field">
      Saved setup
      <Select items={options} value={select.value} onValueChange={(v) => setField(select, String(v ?? ""), "change")}>
        <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
        <SelectContent>
          {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </label>
  )
}

function ModelSelect() {
  const model = field<HTMLInputElement>("#ns-model")
  const router = field<HTMLInputElement>("#ns-router")?.value ?? ""
  const key = field<HTMLInputElement>("#ns-key")?.value ?? ""
  if (!model) return null
  const provider = providerOf(router, key)
  const { name, models } = CATALOG[provider]!
  const listed = [...(field<HTMLDataListElement>("#ns-model-options")?.options ?? [])].map((o) => o.value).filter((v) => v && !models.some((m) => m.value === v))
  const current = model.value.trim()
  const known = models.some((m) => m.value === current) || listed.includes(current)
  const items: Option[] = [
    ...(provider === "anthropic" ? [] : [{ value: "", label: "This site's default model" }]),
    ...models,
    ...listed.map((value) => ({ value, label: value })),
    ...(current && !known ? [{ value: current, label: current }] : []),
  ]
  return (
    <label className="tb-field">
      Model
      <Select items={items} value={current} onValueChange={(v) => setField(model, String(v ?? ""), "input")}>
        <SelectTrigger className="w-full"><SelectValue placeholder="Choose a model" /></SelectTrigger>
        <SelectContent className="max-h-80">
          <SelectGroup>
            <SelectLabel>{name}</SelectLabel>
            {items.map((o) => (
              <SelectItem key={o.value || "default"} value={o.value}>
                <span className="flex flex-col">
                  <span>{o.label}</span>
                  {(o as Option).note && <span className="text-xs text-muted-foreground">{(o as Option).note}</span>}
                </span>
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      {provider === "anthropic" && <span className="ns-hint">Anthropic does not publish its model list to browsers, so these are the exact IDs to use.</span>}
    </label>
  )
}

/** Our dropdowns inside the runtime's AI settings. Render it once the runtime has booted. */
export function RuntimeSettingsControls() {
  // The runtime changes its fields from code (a pasted key fills the provider and model), which fires no event this
  // page hears, so a click or keystroke anywhere in the settings, and changes to the model list, refresh the dropdowns.
  const [tick, refresh] = useReducer((n: number) => n + 1, 0)
  useEffect(() => {
    const body = field(".ns-settings-body")
    if (!body) return
    const later = () => setTimeout(refresh, 0)
    body.addEventListener("input", later, true)
    body.addEventListener("click", later, true)
    body.addEventListener("change", later, true)
    const options = field("#ns-model-options")
    const observer = new MutationObserver(later)
    if (options) observer.observe(options, { childList: true })
    observer.observe(body, { childList: true })
    return () => {
      body.removeEventListener("input", later, true)
      body.removeEventListener("click", later, true)
      body.removeEventListener("change", later, true)
      observer.disconnect()
    }
  }, [])

  void tick // each refresh re-renders, re-reading the runtime's fields
  const profileSpot = spot("profile", profileAnchor())
  const modelSpot = spot("model", modelAnchor())
  return (
    <>
      {profileSpot && createPortal(<ProfileSelect />, profileSpot)}
      {modelSpot && createPortal(<ModelSelect />, modelSpot)}
    </>
  )
}
