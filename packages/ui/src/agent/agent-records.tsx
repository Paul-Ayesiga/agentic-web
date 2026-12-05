import { LinkIcon, Trash2Icon } from "lucide-react"
import { useEffect, useState } from "react"

import { Button } from "../components/button"
import { StatusBadge } from "../kit/status-badge"
import { formatDateTime } from "../lib/format"
import { cn } from "../lib/utils"
import { Args } from "./activity-view"
import { readRecord, savedRecords, saveRecords, type AgentRecord } from "./record"

/** Keep a record from the address bar, then take it out of the address so a reload or a shared link does not carry it. */
function takeFromLink(list: AgentRecord[]) {
  const record = readRecord(location.hash)
  if (!record) return { list, opened: null }
  history.replaceState(history.state, "", location.pathname + location.search)
  const next = [record, ...list.filter((r) => r.id !== record.id)]
  saveRecords(next)
  return { list: next, opened: record.id }
}

// Read once per page: StrictMode runs state initialisers twice, and the first run takes the record out of the address.
let fromPageLoad: ReturnType<typeof takeFromLink> | null = null

/**
 * Exchanges other sites' agents had with this site's agent, as records the visitor carried here in a link (see
 * record.ts). The page shows them; it never received them. `describe` names this site's actions.
 */
export function AgentRecords({ describe, onOpened }: { describe?: (tool: string, args?: Record<string, unknown>) => string; onOpened?: () => void }) {
  const [state, setState] = useState(() => (fromPageLoad ??= takeFromLink(savedRecords())))

  useEffect(() => {
    if (state.opened) onOpened?.()
  }, [state.opened, onOpened])

  // A second link opened in the same tab changes only the fragment.
  useEffect(() => {
    const onHash = () => setState((s) => takeFromLink(s.list))
    window.addEventListener("hashchange", onHash)
    return () => window.removeEventListener("hashchange", onHash)
  }, [])

  const clear = () => {
    saveRecords([])
    setState({ list: [], opened: null })
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        When another site's assistant asks this one something, it runs in your browser on that site. Its{" "}
        <q>Show this exchange</q> link brings the record here in the part of the address after #, which browsers never send to a server. It stays in this
        browser. This site did not watch the exchange and cannot check a record: anyone can make such a link.
      </p>
      {state.list.length === 0 ? (
        <p className="text-sm text-muted-foreground">No records yet.</p>
      ) : (
        <ol className="flex flex-col gap-4">
          {state.list.map((r) => (
            <li key={r.id} className={cn("flex flex-col gap-3 rounded-lg border bg-background p-4", r.id === state.opened && "ring-2 ring-primary")}>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold">From {r.from || "another site"}</p>
                {r.id === state.opened && <StatusBadge tone="info" icon={LinkIcon}>From the link you opened</StatusBadge>}
                <span className="text-xs text-muted-foreground">{r.fromHost} · <time dateTime={r.at}>{formatDateTime(r.at)}</time></span>
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-xs font-medium text-muted-foreground">What their assistant asked</p>
                <p className="rounded-md border-l-2 border-primary/40 bg-muted px-3 py-2 text-sm">{r.request}</p>
              </div>
              {r.steps.length > 0 && (
                <div className="flex flex-col gap-1">
                  <p className="text-xs font-medium text-muted-foreground">What this site's assistant ran</p>
                  <ul className="flex flex-col gap-2">
                    {r.steps.map((s, i) => (
                      <li key={i} className="text-sm">
                        <span className="font-medium">{describe?.(s.tool, s.args) ?? s.tool}</span>
                        {s.status && s.status !== "done" && <span className="text-muted-foreground"> ({s.status})</span>}
                        <Args args={s.args} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="flex flex-col gap-1">
                <p className="text-xs font-medium text-muted-foreground">What it answered</p>
                <p className="max-h-80 overflow-auto rounded-md bg-muted px-3 py-2 text-sm whitespace-pre-wrap">{r.answer.replace(/\*\*|`/g, "") || "No text."}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
      {state.list.length > 0 && (
        <Button variant="ghost" size="sm" className="self-start" onClick={clear}>
          <Trash2Icon /> Clear these records
        </Button>
      )}
    </div>
  )
}
