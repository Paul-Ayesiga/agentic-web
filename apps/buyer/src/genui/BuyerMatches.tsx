import { CircleSlashIcon, FileTextIcon, FlaskConicalIcon, UserRoundXIcon } from "lucide-react"

import { Button } from "@tradebridge/ui/components/button"
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@tradebridge/ui/components/card"
import { EmptyState } from "@tradebridge/ui/kit/states"
import { StatusBadge } from "@tradebridge/ui/kit/status-badge"
import { formatDate, formatDateTime, formatNumber } from "@tradebridge/ui/lib/format"

import type { BuyerMatch, BuyerSearch } from "./schemas"

/** Where a record comes from, in words: the plan's BuyerMatch provenance fields. */
export function Provenance({ buyer }: { buyer: Pick<BuyerMatch, "source" | "checkedAt"> }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
      <span>Demo record</span>
      <span aria-hidden>·</span>
      <span>{buyer.source}, checked {formatDate(buyer.checkedAt)}</span>
      <span aria-hidden>·</span>
      <span className="inline-flex items-center gap-1"><UserRoundXIcon aria-hidden className="size-3.5" /> Cannot be contacted</span>
    </p>
  )
}

function MatchItem({ match, selected, onDraft, compact }: { match: BuyerMatch; selected: boolean; onDraft?: (buyerId: string) => void; compact: boolean }) {
  return (
    <li className={compact ? "flex flex-col gap-1.5 rounded-xl border p-3" : "flex flex-col gap-3 rounded-xl border p-4 data-[selected=true]:border-primary"} data-selected={selected}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold">{match.label} <span className="font-normal text-muted-foreground">· {match.kind}, {match.basedIn}</span></p>
          {!compact && <p className="text-sm text-muted-foreground">{match.profile}</p>}
        </div>
        <StatusBadge tone={match.fit === "strong" ? "success" : "muted"} icon={false}>{match.fit === "strong" ? "Strong fit" : "Partial fit"}</StatusBadge>
      </div>
      {compact ? <p className="text-sm text-muted-foreground">{match.reasons.join(" · ")}</p> : (
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
          {match.reasons.map((reason) => <li key={reason}>{reason}</li>)}
        </ul>
      )}
      {!compact && <Provenance buyer={match} />}
      {onDraft && (
        <Button variant={selected ? "default" : "outline"} size="sm" className="self-start" aria-pressed={selected} onClick={() => onDraft(match.buyerId)}>
          <FileTextIcon aria-hidden /> {selected ? "Drafting an RFQ to this buyer" : "Draft an RFQ to this buyer"}
        </Button>
      )}
    </li>
  )
}

/**
 * A validated search_buyers result: the matches strongest first, each with its reasons, then the buyers in that city
 * that did not match and why, the method, and what a match does not mean. `compact` is for a partner page's embed.
 */
export function BuyerMatches({ data, selected, onDraft, compact = false }: { data: BuyerSearch; selected?: string | null; onDraft?: (buyerId: string) => void; compact?: boolean }) {
  const { request } = data
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading text-2xl font-bold">{data.matches.length ? `${data.matches.length} sample ${data.matches.length === 1 ? "buyer matches" : "buyers match"}` : "No sample buyer matches"}</CardTitle>
        <CardDescription className="text-sm">
          {formatNumber(request.quantityKg)} kg of {request.commodityLabel.toLowerCase()}, delivered to {request.destination}
        </CardDescription>
        <CardAction>
          <StatusBadge tone="warning" icon={FlaskConicalIcon}>Fictional buyers</StatusBadge>
        </CardAction>
      </CardHeader>
      <CardContent className={compact ? "flex flex-col gap-4" : "flex flex-col gap-6"}>
        {data.matches.length ? (
          <ul className="flex flex-col gap-3" aria-label="Matching sample buyers, strongest first">
            {data.matches.map((match) => <MatchItem key={match.buyerId} match={match} selected={match.buyerId === selected} onDraft={onDraft} compact={compact} />)}
          </ul>
        ) : (
          <EmptyState icon={CircleSlashIcon} title="No sample buyer in this city buys this lot" description="Try the other city or the other kind of coffee." />
        )}
        {compact && data.notMatched.length > 0 && (
          <p className="text-sm text-muted-foreground">Not a match: {data.notMatched.map((n) => n.label).join(", ")}. The full page says why.</p>
        )}
        {!compact && data.notMatched.length > 0 && (
          <ul className="flex flex-col gap-1.5 text-sm text-muted-foreground" aria-label="Buyers in this city that did not match">
            {data.notMatched.map((n) => (
              <li key={n.buyerId} className="flex items-start gap-2">
                <CircleSlashIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
                {n.label} does not match. {n.reason}
              </li>
            ))}
          </ul>
        )}
        <details className="text-sm">
          <summary className="cursor-pointer font-medium">How matching works, and what a match does not mean</summary>
          <div className="mt-3 flex flex-col gap-2 text-muted-foreground">
            <p>{data.method}</p>
            <ul className="flex list-disc flex-col gap-1 pl-5">{data.caveats.map((c) => <li key={c}>{c}</li>)}</ul>
          </div>
        </details>
      </CardContent>
      <CardFooter className="flex flex-wrap gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <span className="font-semibold text-warning-foreground">{data.notice}</span>
        <span aria-hidden>·</span>
        <span>Catalogue <span className="font-mono">{data.catalogueVersion}</span></span>
        <span aria-hidden>·</span>
        <span>Matched {formatDateTime(data.searchedAt)}</span>
      </CardFooter>
    </Card>
  )
}
