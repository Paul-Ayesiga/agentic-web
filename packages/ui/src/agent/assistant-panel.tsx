import { ArrowLeftIcon, BotIcon, CircleAlertIcon, HandIcon, KeyRoundIcon, LoaderCircleIcon, Maximize2Icon, MessageCircleIcon, Minimize2Icon, Settings2Icon, SquarePenIcon, XIcon, type LucideIcon } from "lucide-react"
import { lazy, memo, Suspense, useEffect, useId, useRef, useState, type ReactNode } from "react"

import { Button } from "../components/button"
import { cn } from "../lib/utils"
import { useAgentRuntime, type Booted, type RuntimeStatus } from "./agent-runtime"
import { useLiveAnswer } from "./live-answer"
import { askAssistant, newChat, useRuntimeChat, type ChatSnapshot } from "./runtime-chat"
import { ConsentModeSwitch } from "./consent-mode-switch"
import { ThemeSwitch } from "./theme-switch"

export const ASSISTANT_ID = "assistant"

// Only Settings needs the dropdowns (and the Select behind them), so they load the first time Settings opens.
const RuntimeSettingsControls = lazy(() => import("./runtime-settings").then((m) => ({ default: m.RuntimeSettingsControls })))

export type Suggestion = { text: string; icon?: LucideIcon }

/** A runtime slot. Memoised and prop-stable, so React renders the empty element once and never touches what the runtime puts in it. */
export const Slot = memo(function Slot({ name, className }: { name: "header" | "chat" | "agents" | "settings"; className?: string }) {
  return <div data-ns-slot={name} className={className} />
})

export function ConnectionLine({ chat, runtime }: { chat: ChatSnapshot; runtime: string }) {
  // While a turn runs, say so: what the runtime is doing, or that it waits for the visitor.
  if (chat.chat === "busy") {
    return (
      <p className="flex min-w-0 items-center gap-1.5 text-xs" role="status">
        <span aria-hidden className={cn("size-2 shrink-0 rounded-full", chat.waiting ? "bg-warning" : "animate-pulse bg-primary")} />
        <span className={cn("truncate", chat.waiting ? "font-medium text-warning-foreground" : "text-foreground")}>
          {chat.waiting ? "Waiting for your OK" : chat.statusText || "Working…"}
        </span>
      </p>
    )
  }
  const [tone, text] =
    runtime === "failed" ? ["bg-destructive", "Could not load"]
    : chat.connection === "needs-key" ? ["bg-muted-foreground", "Not connected to an AI provider"]
    : chat.connection === "error" ? ["bg-destructive", "Problem reaching the AI provider"]
    : chat.connection === "ready" ? ["bg-success", chat.connectionText ? `Connected · ${chat.connectionText.replace(/^real LLM \((.*)\)$/, "$1")}` : "Ready"]
    : ["bg-muted-foreground", "Starting…"]
  return (
    <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
      <span aria-hidden className={cn("size-2 shrink-0 rounded-full", tone)} />
      <span className="truncate">{text}</span>
    </p>
  )
}

/**
 * The browser tab says what the assistant is doing, so a visitor on another tab knows it is still working, that it
 * waits for them, or that the answer is ready.
 */
export function useWorkTitle(chat: ChatSnapshot) {
  const base = useRef<string | null>(null)
  const wasBusy = useRef(false)
  const busy = chat.chat === "busy"

  useEffect(() => {
    base.current ??= document.title
    const name = base.current
    if (busy) document.title = `${chat.waiting ? "◐ Needs your OK" : "● Working…"} · ${name}`
    else if (wasBusy.current && document.hidden) document.title = `✓ Answer ready · ${name}`
    else document.title = name
    wasBusy.current = busy
  }, [busy, chat.waiting])

  useEffect(() => {
    const onVisible = () => {
      if (!document.hidden && base.current && document.title.startsWith("✓")) document.title = base.current
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
  }, [])
}

/**
 * The button that opens the assistant, at the bottom right. While the assistant works it says so, and when a consent
 * card waits it asks for the visitor, so a closed panel never looks idle.
 */
export function AssistantLauncher({ open, onOpen, label }: { open: boolean; onOpen: () => void; label: string }) {
  const chat = useRuntimeChat()
  if (open) return null
  const busy = chat.chat === "busy"
  return (
    <Button id="assistant-launcher" size="lg" aria-expanded={false} aria-controls={ASSISTANT_ID} onClick={onOpen}
      className={cn("fixed right-4 bottom-4 z-40 rounded-full shadow-sheet sm:right-6 sm:bottom-6",
        busy && chat.waiting && "border border-warning bg-warning-soft text-warning-foreground hover:bg-warning-soft/80")}>
      {busy && chat.waiting ? <><HandIcon aria-hidden /> Needs your OK</>
        : busy ? <><LoaderCircleIcon aria-hidden className="animate-spin" /> Working…</>
        : <><BotIcon aria-hidden /> {label}</>}
    </Button>
  )
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <div>
        <h3 id={id} className="text-sm font-semibold">{title}</h3>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  )
}

function Welcome({ heading, intro, suggestions, chat, onNeedKey }: { heading: string; intro: string; suggestions: Suggestion[]; chat: ChatSnapshot; onNeedKey: () => void }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 overflow-y-auto px-4 py-8 text-center sm:px-6">
      <span aria-hidden className="flex size-14 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
        <BotIcon className="size-7" />
      </span>
      <div className="flex max-w-sm flex-col gap-2">
        <p className="font-heading text-2xl font-bold">{heading}</p>
        <p className="text-sm text-muted-foreground">{intro}</p>
      </div>
      {chat.chat !== "missing" && suggestions.length > 0 && (
        <ul aria-label="Questions you can tap" className="w-full divide-y overflow-hidden rounded-xl bg-muted text-left">
          {suggestions.map(({ text, icon: Icon = MessageCircleIcon }) => (
            <li key={text}>
              <button
                type="button"
                disabled={chat.chat === "busy"}
                onClick={() => (chat.connection === "needs-key" ? onNeedKey() : askAssistant(text))}
                className="flex min-h-12 w-full items-center gap-3 px-4 py-3 text-left text-sm transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none disabled:opacity-50"
              >
                <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                {text}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/**
 * The assistant's settings: appearance, consent mode, the runtime's own AI settings, the agents and technical details.
 * The runtime's slots live here, so it renders in both the sheet and the full page, hidden or not, and never unmounts.
 */
export function SettingsBody({ runtime, shown, onBack, className }: { runtime: RuntimeStatus; shown: boolean; onBack: () => void; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-8 p-4 sm:p-6", className)}>
      <Button variant="ghost" size="sm" className="-ml-2 self-start" onClick={onBack}>
        <ArrowLeftIcon /> Back to the chat
      </Button>
      <Section title="Appearance">
        <ThemeSwitch aria-label="Colour theme" />
      </Section>
      <Section title="Contacting other sites" description="How much the assistant asks before it sends a request to a partner site. Anything that changes data or cannot be undone always asks.">
        <ConsentModeSwitch aria-label="When to ask before contacting another site" />
      </Section>
      <Section title="AI model" description="The assistant runs on an AI provider you choose. Your key stays in this browser and goes only to that provider.">
        {/* The runtime puts only its settings body in a slot inside <details>, with no gear summary of its own. */}
        <details open className="tb-ai-settings">
          <summary>AI model settings</summary>
          <Slot name="settings" />
        </details>
        {runtime === "ready" && shown && <Suspense><RuntimeSettingsControls /></Suspense>}
      </Section>
      <Section title="Assistants on this page" description="Each one lights up while it works on your request.">
        <Slot name="agents" />
      </Section>
      <Section title="Technical details">
        <Slot name="header" />
      </Section>
    </div>
  )
}

/** Open and wide, kept for this tab so "Save and start" in the AI settings, which reloads the page, comes back to the chat. */
export function useAssistantLayout() {
  const [layout, setLayout] = useState<{ open: boolean; wide: boolean }>(() => {
    try {
      return { open: false, wide: false, ...JSON.parse(sessionStorage.getItem("tradebridge-assistant") ?? "{}") }
    } catch {
      return { open: false, wide: false }
    }
  })
  useEffect(() => {
    try { sessionStorage.setItem("tradebridge-assistant", JSON.stringify(layout)) } catch { /* not kept; nothing breaks */ }
  }, [layout])
  return {
    ...layout,
    setOpen: (open: boolean) => setLayout((l) => ({ ...l, open })),
    setWide: (wide: boolean) => setLayout((l) => ({ ...l, wide })),
  }
}

/**
 * The official runtime's chat in a sheet at the right edge: full screen on phones, 448px from sm, 768px when widened on
 * large screens (the page makes room for it from lg). A header with New chat, Settings, Widen and Close; a welcome with
 * tappable questions until the first message; settings in their own view. Closed, it is hidden, not unmounted, so the
 * runtime and the conversation stay.
 */
export function AssistantPanel({
  open,
  onClose,
  wide,
  onWideChange,
  siteBase,
  title = "Assistant",
  heading,
  intro,
  suggestions,
  notice,
  onBoot,
}: {
  open: boolean
  onClose: () => void
  wide: boolean
  onWideChange: (wide: boolean) => void
  siteBase: string
  title?: string
  /** The welcome's big line, such as "Where is your coffee going?" */
  heading: string
  intro: string
  suggestions: Suggestion[]
  /** One quiet line under the message box: where messages go and what the assistant cannot do. */
  notice: string
  /** Stable (module level or useCallback): gets the runtime's engine and trace once it boots. */
  onBoot?: (booted: Booted) => void
}) {
  const [view, setView] = useState<"chat" | "settings">("chat")
  const runtime = useAgentRuntime(siteBase, onBoot)
  useLiveAnswer(runtime === "ready")
  const chat = useRuntimeChat()
  useWorkTitle(chat)
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (!open) return
    headingRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onClose])

  const settings = view === "settings"
  return (
    <aside
      id={ASSISTANT_ID}
      aria-labelledby="assistant-heading"
      className={cn(
        "fixed inset-y-0 right-0 z-50 w-full min-w-0 flex-col bg-background sm:w-md sm:border-l sm:shadow-sheet lg:transition-[width]",
        wide && "lg:w-3xl",
        open ? "flex" : "hidden",
      )}
    >
      <header className="flex h-16 shrink-0 items-center gap-1 border-b pr-2 pl-4">
        <div className="min-w-0 flex-1">
          <h2 id="assistant-heading" ref={headingRef} tabIndex={-1} className="font-heading text-lg font-bold focus-visible:outline-none">
            {settings ? "Settings" : title}
          </h2>
          <ConnectionLine chat={chat} runtime={runtime} />
        </div>
        <Button variant="ghost" size="icon" aria-label="Start a new chat" title="New chat" disabled={!chat.started || chat.chat === "busy"}
          onClick={() => { newChat(); setView("chat") }}>
          <SquarePenIcon />
        </Button>
        <Button variant={settings ? "secondary" : "ghost"} size="icon" aria-label="Settings" title="Settings" aria-pressed={settings}
          onClick={() => setView(settings ? "chat" : "settings")}>
          <Settings2Icon />
        </Button>
        <Button variant="ghost" size="icon" className="hidden lg:inline-flex" aria-label={wide ? "Make the assistant narrower" : "Make the assistant wider"}
          title={wide ? "Narrower" : "Wider"} onClick={() => onWideChange(!wide)}>
          {wide ? <Minimize2Icon /> : <Maximize2Icon />}
        </Button>
        <Button variant="ghost" size="icon" aria-label="Close the assistant" title="Close" onClick={onClose}>
          <XIcon />
        </Button>
      </header>

      <div id="agent-app" data-started={chat.started} className="flex min-h-0 flex-1 flex-col">
        <div hidden={settings} className="min-h-0 flex-1 flex-col data-[shown=true]:flex" data-shown={!settings}>
          {runtime === "failed" && (
            <p role="alert" className="m-4 flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
              <CircleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
              The assistant could not load. You can still use the page directly.
            </p>
          )}
          {chat.connection === "needs-key" && (
            <div className="m-4 mb-0 flex flex-wrap items-center gap-3 rounded-lg bg-muted p-3 text-sm">
              <KeyRoundIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              <p className="min-w-0 flex-1">Connect an AI provider to start chatting.</p>
              <Button size="sm" onClick={() => setView("settings")}>Connect</Button>
            </div>
          )}
          {!chat.started && <Welcome heading={heading} intro={intro} suggestions={suggestions} chat={chat} onNeedKey={() => setView("settings")} />}
          <Slot name="chat" className="tb-chat-slot" />
          <p className="px-4 pb-3 text-center text-xs text-muted-foreground">{notice}</p>
        </div>

        <div hidden={!settings} className="min-h-0 flex-1 overflow-y-auto">
          <SettingsBody runtime={runtime} shown={settings} onBack={() => setView("chat")} />
        </div>
      </div>
    </aside>
  )
}
