"use client"

import { Radio } from "@base-ui/react/radio"
import { RadioGroup } from "@base-ui/react/radio-group"
import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

import { cn } from "../../lib/utils"

export interface SegmentedOption<T extends string> {
  value: T
  label: ReactNode
  icon?: LucideIcon
  disabled?: boolean
}

/**
 * One of a few options as a row of segments: billing interval, chart range, view mode. A radio
 * group underneath, so Tab enters it once and the arrow keys move the choice. Heights match the controls: `sm` 32,
 * `default` 36. Five options at most; more belong in a `Select`.
 */
export function Segmented<T extends string>({
  value,
  onValueChange,
  options,
  size = "default",
  disabled,
  className,
  ...aria
}: {
  value: T
  onValueChange: (value: T) => void
  options: readonly SegmentedOption<T>[]
  size?: "sm" | "default"
  disabled?: boolean
  className?: string
  /** Name the choice: a visible label's id, or a label. */
  "aria-labelledby"?: string
  "aria-label"?: string
}) {
  return (
    <RadioGroup
      value={value}
      onValueChange={(next) => onValueChange(next as T)}
      disabled={disabled}
      data-size={size}
      className={cn(
        "inline-flex max-w-full min-w-0 items-stretch gap-0.5 overflow-x-auto rounded-lg border bg-muted p-0.5",
        size === "sm" ? "h-8" : "h-9",
        className
      )}
      {...aria}
    >
      {options.map(({ value: option, label, icon: Icon, disabled: off }) => (
        <Radio.Root
          key={option}
          value={option}
          disabled={off}
          className={cn(
            "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none",
            "hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset data-disabled:pointer-events-none data-disabled:opacity-50",
            "data-checked:bg-background data-checked:text-foreground data-checked:shadow-xs",
            size === "sm" && "px-2.5"
          )}
        >
          {Icon && <Icon aria-hidden className="size-4" />}
          {label}
        </Radio.Root>
      ))}
    </RadioGroup>
  )
}
