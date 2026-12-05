import { CheckIcon, CopyIcon, MailXIcon } from "lucide-react"
import { useState } from "react"

import { Button } from "@tradebridge/ui/components/button"
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@tradebridge/ui/components/card"
import { StatusBadge } from "@tradebridge/ui/kit/status-badge"
import { formatDateTime } from "@tradebridge/ui/lib/format"

import { Provenance } from "./BuyerMatches"
import type { RfqDraft as Draft } from "./schemas"

/**
 * A validated draft_rfq result: the subject and body exactly as the site drafted them, the review notes, and a copy
 * button. There is no send button, because this site cannot send anything.
 */
export function RfqDraft({ data, compact = false }: { data: Draft; compact?: boolean }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${data.subject}\n\n${data.body}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard blocked: the text is still on the page to select by hand.
    }
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading text-xl font-bold">{compact ? `Draft message to ${data.buyer.label}` : `Request for quotation to ${data.buyer.label}`}</CardTitle>
        <CardDescription className="text-sm">{data.buyer.kind}, {data.buyer.basedIn}. {data.buyer.label} is fictional.</CardDescription>
        <CardAction>
          <StatusBadge tone="warning" icon={MailXIcon}>Draft, not sent</StatusBadge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-medium text-muted-foreground">Subject</p>
          <p className="font-medium">{data.subject}</p>
        </div>
        {/* The embedding page shows the message to edit; here it stays one tap away. */}
        <details className="text-sm" open={!compact}>
          <summary className={compact ? "cursor-pointer font-medium" : "sr-only"}>Read the message</summary>
          <pre className="mt-2 max-w-full overflow-x-auto rounded-lg border bg-muted p-4 font-sans text-sm whitespace-pre-wrap">{data.body}</pre>
        </details>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-muted-foreground">
          {data.reviewNotes.map((note) => <li key={note}>{note}</li>)}
        </ul>
        {!compact && (
          <>
            <Provenance buyer={data.buyer} />
            <Button variant="outline" className="self-start" onClick={copy}>
              {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />} {copied ? "Copied" : "Copy the draft"}
            </Button>
          </>
        )}
      </CardContent>
      <CardFooter className="flex flex-wrap gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <span className="font-semibold text-warning-foreground">{data.notice}</span>
        <span aria-hidden>·</span>
        <span>Drafted {formatDateTime(data.preparedAt)}</span>
      </CardFooter>
    </Card>
  )
}
