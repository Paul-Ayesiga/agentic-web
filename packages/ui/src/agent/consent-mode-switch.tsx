import { HandIcon, RepeatIcon, ZapIcon } from "lucide-react"

import { ChoiceCards } from "../kit/fields/choice-cards"
import { setConsentMode, useConsentMode, type ConsentMode } from "./consent-mode"

const OPTIONS = [
  { value: "manual", icon: HandIcon, title: "Ask every time", description: "A card shows what would be sent before each call to another site." },
  { value: "once", icon: RepeatIcon, title: "Ask once per site", description: "Your first yes to a site covers its later calls until the page reloads." },
  { value: "autopilot", icon: ZapIcon, title: "Autopilot", description: "Calls the partner sites this site lists without a card. The chat notes each call and what was sent." },
] as const

/** Manual, once per site, or autopilot: for settings. */
export function ConsentModeSwitch(props: { "aria-labelledby"?: string; "aria-label"?: string }) {
  const mode = useConsentMode()
  return <ChoiceCards<ConsentMode> columns={1} value={mode} onValueChange={setConsentMode} options={OPTIONS} {...props} />
}
