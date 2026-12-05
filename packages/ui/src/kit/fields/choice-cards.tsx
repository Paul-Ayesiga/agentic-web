"use client"

import { CheckboxGroup } from "@base-ui/react/checkbox-group"
import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

import { Badge } from "../../components/badge"
import { Checkbox } from "../../components/checkbox"
import { RadioGroup, RadioGroupItem } from "../../components/radio-group"
import { cn } from "../../lib/utils"

export interface Choice<T extends string> {
  value: T
  title: ReactNode
  /** What choosing it means, in a sentence. */
  description?: ReactNode
  icon?: LucideIcon
  /** A short tag beside the title: "Popular", "Beta". */
  badge?: ReactNode
  disabled?: boolean
}

type Selection<T extends string> =
  | { multiple?: false; value: T; onValueChange: (value: T) => void }
  | { multiple: true; value: T[]; onValueChange: (value: T[]) => void }

const COLUMNS = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3" } as const

/**
 * A choice between a few options, each a card with an icon, a title and a line saying what it means:
 * a plan, an environment, a retention period. Real radios underneath (checkboxes with `multiple`), so
 * the arrow keys move between cards and a screen reader reads "radio, 2 of 3"; the dot or tick shows the choice, not
 * the colour alone. One column on phones, `columns` from `sm`. Name it with `aria-label` or `aria-labelledby`.
 */
export function ChoiceCards<T extends string>({
  options,
  columns = 2,
  className,
  "aria-label": label,
  "aria-labelledby": labelledBy,
  ...selection
}: Selection<T> & {
  options: readonly Choice<T>[]
  columns?: 1 | 2 | 3
  className?: string
  "aria-label"?: string
  "aria-labelledby"?: string
}) {
  const grid = cn("grid w-full min-w-0 grid-cols-1 gap-3", COLUMNS[columns], className)
  const cards = options.map((option) => (
    <Card key={option.value} option={option}>
      {selection.multiple ? (
        <Checkbox value={option.value} disabled={option.disabled} className="mt-0.5" />
      ) : (
        <RadioGroupItem value={option.value} disabled={option.disabled} className="mt-0.5" />
      )}
    </Card>
  ))

  if (selection.multiple) {
    return (
      <CheckboxGroup
        value={selection.value}
        onValueChange={(value) => selection.onValueChange(value as T[])}
        className={grid}
        aria-label={label}
        aria-labelledby={labelledBy}
      >
        {cards}
      </CheckboxGroup>
    )
  }
  return (
    <RadioGroup
      value={selection.value}
      onValueChange={(value) => selection.onValueChange(value as T)}
      className={grid}
      aria-label={label}
      aria-labelledby={labelledBy}
    >
      {cards}
    </RadioGroup>
  )
}

function Card<T extends string>({ option, children }: { option: Choice<T>; children: ReactNode }) {
  const { title, description, icon: Icon, badge } = option
  return (
    <label
      className={cn(
        "flex min-w-0 cursor-pointer items-start gap-3 rounded-xl border bg-card p-4 transition-colors",
        "hover:border-input has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
        "has-data-checked:border-primary has-data-checked:bg-secondary/40",
        "has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50 has-data-disabled:hover:border-border"
      )}
    >
      {children}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-semibold">
          {Icon && <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />}
          {title}
          {badge && <Badge variant="secondary">{badge}</Badge>}
        </span>
        {description && <span className="text-xs text-muted-foreground">{description}</span>}
      </span>
    </label>
  )
}
