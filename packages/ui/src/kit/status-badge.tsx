import { CircleAlertIcon, CircleCheckIcon, CircleDashedIcon, CircleXIcon, InfoIcon, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

import { Badge } from "../components/badge"

export type Tone = "success" | "warning" | "destructive" | "info" | "muted"

const ICON: Record<Tone, LucideIcon> = {
  success: CircleCheckIcon,
  warning: CircleAlertIcon,
  destructive: CircleXIcon,
  info: InfoIcon,
  muted: CircleDashedIcon,
}

/**
 * A status as a tag: a soft tone, an icon and a word. The icon and the word carry the meaning, so it still reads
 * without colour. Map a domain status to a tone once, next to the domain (for example `ORG_STATUS`).
 */
export function StatusBadge({ tone, icon, children }: { tone: Tone; icon?: LucideIcon | false; children: ReactNode }) {
  const Icon = icon === false ? null : (icon ?? ICON[tone])
  return (
    <Badge variant={tone}>
      {Icon && <Icon aria-hidden />}
      {children}
    </Badge>
  )
}
