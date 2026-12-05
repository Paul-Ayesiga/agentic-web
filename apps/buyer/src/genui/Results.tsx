import { CircleXIcon, UsersIcon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@tradebridge/ui/components/alert"
import { EmptyState } from "@tradebridge/ui/kit/states"

import { BuyerMatches } from "./BuyerMatches"
import { RfqDraft } from "./RfqDraft"
import { buyerSearchSchema, refusalSchema, rfqDraftSchema } from "./schemas"

function Unreadable({ what }: { what: string }) {
  return (
    <Alert variant="destructive">
      <CircleXIcon aria-hidden />
      <AlertTitle>The {what} could not be shown</AlertTitle>
      <AlertDescription>Change any detail of the lot to match again.</AlertDescription>
    </Alert>
  )
}

/**
 * The match list and, when a buyer is picked, the RFQ draft: each rendered only from a site action's result that
 * parses, never falling back to the raw payload.
 */
export function Results({ search, draft, selected, onDraft, compact = false }: { search: unknown; draft: unknown; selected?: string | null; onDraft?: (buyerId: string) => void; compact?: boolean }) {
  const refused = refusalSchema.safeParse(search)
  if (refused.success) return <EmptyState icon={UsersIcon} title="Complete the lot to see matching buyers" description={refused.data.reason} />
  const matches = buyerSearchSchema.safeParse(search)
  if (!matches.success) {
    console.error("The search result failed validation", matches.error.issues)
    return <Unreadable what="matches" />
  }
  const draftRefused = refusalSchema.safeParse(draft)
  const drafted = draft ? rfqDraftSchema.safeParse(draft) : null
  if (drafted && !drafted.success && !draftRefused.success) console.error("The draft failed validation", drafted.error.issues)
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <BuyerMatches data={matches.data} selected={selected} onDraft={onDraft} compact={compact} />
      {draftRefused.success && (
        <Alert variant="destructive">
          <CircleXIcon aria-hidden />
          <AlertTitle>No draft for this buyer</AlertTitle>
          <AlertDescription>{draftRefused.data.reason}</AlertDescription>
        </Alert>
      )}
      {drafted?.success && <RfqDraft data={drafted.data} compact={compact} />}
      {drafted && !drafted.success && !draftRefused.success && <Unreadable what="draft" />}
    </div>
  )
}
