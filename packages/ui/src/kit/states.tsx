import { CircleXIcon, InboxIcon, LockIcon, RotateCwIcon, SearchXIcon, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "../components/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "../components/empty"
import { Skeleton } from "../components/skeleton"
import { cn } from "../lib/utils"

/**
 * The states every data view has besides "here is the data". Every list, table, chart and detail page renders one of
 * these while loading, when empty, when filtered to nothing, on error and without access: never a blank area.
 */
export function EmptyState({
  icon: Icon = InboxIcon,
  title,
  description,
  action,
  compact = false,
  tone = "default",
  className,
}: {
  icon?: LucideIcon
  title: string
  description?: ReactNode
  /** The next step: usually the button that creates the first item. */
  action?: ReactNode
  /** Inside a table, card or chart: less padding, no border. */
  compact?: boolean
  /** `destructive` for errors: a red icon, title and edge. */
  tone?: "default" | "destructive"
  className?: string
}) {
  const error = tone === "destructive"
  return (
    <Empty
      className={cn(
        compact ? "gap-3 p-6 md:p-8" : "border border-dashed",
        error && !compact && "border-destructive/40 bg-destructive-soft/40",
        className,
      )}
    >
      <EmptyHeader>
        <EmptyMedia variant="icon" className={cn(error && "bg-destructive-soft text-destructive")}>
          <Icon />
        </EmptyMedia>
        <EmptyTitle className={cn(error && "text-destructive")}>{title}</EmptyTitle>
        {description && <EmptyDescription>{description}</EmptyDescription>}
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  )
}

/** Filters or a search matched nothing: says so and offers to clear them. */
export function NoResultsState({ onClear, compact = true }: { onClear?: () => void; compact?: boolean }) {
  return (
    <EmptyState
      compact={compact}
      icon={SearchXIcon}
      title="Nothing matches"
      description="Try another search, or clear the filters."
      action={
        onClear && (
          <Button variant="outline" size="sm" onClick={onClear}>
            Clear filters
          </Button>
        )
      }
    />
  )
}

/** Loading failed. Says what failed in plain words and offers a retry; never shows a stack trace. */
export function ErrorState({
  title = "This could not be loaded",
  description = "Check your connection and try again. If it keeps failing, contact support.",
  onRetry,
  compact = false,
}: {
  title?: string
  description?: ReactNode
  onRetry?: () => void
  compact?: boolean
}) {
  return (
    <EmptyState
      compact={compact}
      tone="destructive"
      icon={CircleXIcon}
      title={title}
      description={description}
      action={
        onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RotateCwIcon /> Try again
          </Button>
        )
      }
    />
  )
}

/** The viewer lacks the permission for this page or section. */
export function NoAccessState({ what = "this page" }: { what?: string }) {
  return (
    <EmptyState
      icon={LockIcon}
      title="You do not have access"
      description={`Your role does not include ${what}. Ask an owner of this organization to give you access.`}
    />
  )
}

/** Placeholder lines while a block of text or a card loads: the same height as what it stands for. */
export function LoadingLines({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div role="status" aria-label="Loading" className={cn("flex flex-col gap-2.5", className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn("h-4", i === lines - 1 ? "w-3/5" : "w-full")} />
      ))}
    </div>
  )
}
