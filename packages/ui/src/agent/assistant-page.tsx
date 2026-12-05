import { CircleAlertIcon, KeyRoundIcon, MessageCircleIcon, Settings2Icon, SquarePenIcon, type LucideIcon } from "lucide-react"
import { useState, type ReactNode } from "react"

import { Button } from "../components/button"
import { useAgentRuntime, type Booted } from "./agent-runtime"
import { ASSISTANT_ID, ConnectionLine, SettingsBody, Slot, useWorkTitle, type Suggestion } from "./assistant-panel"
import { useLiveAnswer } from "./live-answer"
import { askAssistant, newChat, useRuntimeChat } from "./runtime-chat"

/**
 * The official runtime's chat as the whole page: a slim top bar, the conversation in a centred column, and the
 * message box floating at the bottom. Before the first message the box sits in the middle under a big question,
 * with tappable suggestions; it grows wider and taller while it has focus or text, and its ring turns while the
 * agents work (agent.css, "Full-page chat"). `aside` sits beside the conversation, such as a workspace.
 */
export function AssistantPage({
  siteBase,
  onBoot,
  icon: Icon,
  title,
  heading,
  intro,
  suggestions,
  notice,
  banner,
  headerExtra,
  aside,
}: {
  siteBase: string
  /** Stable (module level or useCallback): gets the runtime's engine and trace once it boots. */
  onBoot?: (booted: Booted) => void
  icon: LucideIcon
  title: string
  heading: string
  intro: ReactNode
  suggestions: Suggestion[]
  /** One quiet line under the message box: where messages go and what the assistant cannot do. */
  notice: string
  /** A line above the top bar, such as a demo-data notice. */
  banner?: ReactNode
  /** More buttons at the end of the top bar. */
  headerExtra?: ReactNode
  aside?: ReactNode
}) {
  const [view, setView] = useState<"chat" | "settings">("chat")
  const runtime = useAgentRuntime(siteBase, onBoot)
  useLiveAnswer(runtime === "ready")
  const chat = useRuntimeChat()
  useWorkTitle(chat)
  const settings = view === "settings"
  const ask = (text: string) => (chat.connection === "needs-key" ? setView("settings") : askAssistant(text))

  return (
    <div className="flex h-svh flex-col bg-background">
      {banner}
      <header className="flex h-16 shrink-0 items-center gap-1 border-b px-3 sm:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Icon className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-heading text-base font-bold">{title}</p>
            <ConnectionLine chat={chat} runtime={runtime} />
          </div>
        </div>
        <Button variant="ghost" size="icon" aria-label="Start a new chat" title="New chat" disabled={!chat.started || chat.chat === "busy"}
          onClick={() => { newChat(); setView("chat") }}>
          <SquarePenIcon />
        </Button>
        <Button variant={settings ? "secondary" : "ghost"} size="icon" aria-label="Settings" title="Settings" aria-pressed={settings}
          onClick={() => setView(settings ? "chat" : "settings")}>
          <Settings2Icon />
        </Button>
        {headerExtra}
      </header>

      <div className="flex min-h-0 flex-1">
        <main id={ASSISTANT_ID} aria-label="Conversation" className="flex min-w-0 flex-1 flex-col">
          <div id="agent-app" data-started={chat.started} className="tb-page flex min-h-0 flex-1 flex-col">
            <div hidden={settings} data-shown={!settings} className="min-h-0 flex-1 flex-col data-[shown=true]:flex">
              {runtime === "failed" && (
                <p role="alert" className="mx-auto mt-4 flex w-[min(100%-2rem,48rem)] items-start gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                  <CircleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
                  The assistant could not load. You can still use the workspace directly.
                </p>
              )}
              {chat.connection === "needs-key" && (
                <div className="mx-auto mt-4 flex w-[min(100%-2rem,48rem)] flex-wrap items-center gap-3 rounded-lg bg-muted p-3 text-sm">
                  <KeyRoundIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                  <p className="min-w-0 flex-1">Connect an AI provider to start.</p>
                  <Button size="sm" onClick={() => setView("settings")}>Connect</Button>
                </div>
              )}
              <div className="tb-stage">
                {!chat.started && (
                  <div className="tb-hero flex flex-col items-center gap-3 px-4 text-center">
                    <h1 className="font-heading text-3xl font-bold text-balance sm:text-5xl">{heading}</h1>
                    <div className="max-w-xl text-base text-pretty text-muted-foreground">{intro}</div>
                  </div>
                )}
                <Slot name="chat" className="tb-chat-slot" />
                {!chat.started && chat.chat !== "missing" && suggestions.length > 0 && (
                  <ul aria-label="Things you can ask" className="tb-chips mx-auto flex w-[min(100%-2rem,48rem)] flex-wrap justify-center gap-2">
                    {suggestions.map(({ text, icon: ChipIcon = MessageCircleIcon }) => (
                      <li key={text}>
                        <button
                          type="button"
                          disabled={chat.chat === "busy"}
                          onClick={() => ask(text)}
                          className="flex min-h-10 items-center gap-2 rounded-full border bg-card px-4 py-2 text-left text-sm transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50"
                        >
                          <ChipIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                          {text}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <p className="px-4 pb-3 text-center text-xs text-muted-foreground">{notice}</p>
            </div>
            <div hidden={!settings} className="min-h-0 flex-1 overflow-y-auto">
              <SettingsBody runtime={runtime} shown={settings} onBack={() => setView("chat")} className="mx-auto max-w-2xl" />
            </div>
          </div>
        </main>
        {aside}
      </div>
    </div>
  )
}
