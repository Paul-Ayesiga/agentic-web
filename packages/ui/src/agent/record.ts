// A record of one exchange between two sites' agents, which the visitor carries from one site to the other in a
// link's # fragment. Browsers never send the fragment to a server, so the receiving site sees it only in the
// visitor's own browser, and only when the visitor opens the link. It holds only what crossed between the sites:
// the request sent, the partner's steps and its answer. Never the visitor's own question or anything else private.

export const RECORD_PARAM = "agent-record"
const RECORDS_KEY = "tradebridge-agent-records"
const MAX_RECORDS = 20

export type RecordStep = { tool: string; args?: Record<string, unknown>; status: string }
export type AgentRecord = {
  v: 1
  id: string
  /** ISO time of the exchange. */
  at: string
  /** The asking site's name and host. */
  from: string
  fromHost: string
  /** The answering site's name. */
  to: string
  request: string
  answer: string
  steps: RecordStep[]
}

const toBase64Url = (text: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(text))).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "")

const fromBase64Url = (code: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(code.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0)))

/** The partner page's address with the record in its fragment. */
export const recordHref = (siteUrl: string, record: AgentRecord) => {
  const url = new URL(siteUrl)
  url.hash = `${RECORD_PARAM}=${toBase64Url(JSON.stringify(record))}`
  return url.href
}

const str = (v: unknown, max: number) => (typeof v === "string" && v.length <= max ? v : null)
const scalar = (v: unknown) => ["string", "number", "boolean"].includes(typeof v)

/** The record in a # fragment, checked field by field, or null. Anyone can make such a link: it is not proof. */
export function readRecord(hash: string): AgentRecord | null {
  const code = new URLSearchParams(hash.replace(/^#/, "")).get(RECORD_PARAM)
  if (!code || code.length > 40_000) return null
  try {
    const r = JSON.parse(fromBase64Url(code)) as Record<string, unknown>
    const steps = Array.isArray(r.steps) ? r.steps.slice(0, 20) : []
    const record: AgentRecord = {
      v: 1,
      id: str(r.id, 80) ?? "",
      at: str(r.at, 40) ?? "",
      from: str(r.from, 120) ?? "",
      fromHost: str(r.fromHost, 200) ?? "",
      to: str(r.to, 120) ?? "",
      request: str(r.request, 2000) ?? "",
      answer: str(r.answer, 8000) ?? "",
      steps: steps.flatMap((s: Record<string, unknown>) => {
        const tool = str(s?.tool, 80)
        if (!tool) return []
        const args = Object.fromEntries(Object.entries(s.args && typeof s.args === "object" ? s.args : {})
          .filter(([, v]) => scalar(v) || (Array.isArray(v) && v.every(scalar)))
          .slice(0, 20))
        return [{ tool, args, status: str(s.status, 20) ?? "" }]
      }),
    }
    if (r.v !== 1 || !record.id || !record.request || Number.isNaN(Date.parse(record.at))) return null
    return record
  } catch {
    return null
  }
}

/** Records this browser has opened on this site, newest first. */
export function savedRecords(): AgentRecord[] {
  try {
    const saved = JSON.parse(localStorage.getItem(RECORDS_KEY) ?? "[]")
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

export function saveRecords(records: AgentRecord[]) {
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records.slice(0, MAX_RECORDS)))
  } catch {
    // Storage full or blocked: the record still shows until the page closes.
  }
}
