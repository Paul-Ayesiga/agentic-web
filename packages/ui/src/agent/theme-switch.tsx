import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react"

import { Button } from "../components/button"
import { Segmented } from "../kit/fields/segmented"
import { setTheme, useIsDark, useTheme, type ThemeChoice } from "./theme"

const OPTIONS = [
  { value: "light", label: "Light", icon: SunIcon },
  { value: "dark", label: "Dark", icon: MoonIcon },
  { value: "system", label: "Device", icon: MonitorIcon },
] as const

/** Light, dark, or follow the device: for settings. */
export function ThemeSwitch(props: { "aria-labelledby"?: string; "aria-label"?: string }) {
  const theme = useTheme()
  return <Segmented<ThemeChoice> value={theme} onValueChange={setTheme} options={OPTIONS} {...props} />
}

/** One tap between light and dark: for a page header. */
export function ThemeToggle() {
  const dark = useIsDark()
  return (
    <Button variant="ghost" size="icon" aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} onClick={() => setTheme(dark ? "light" : "dark")}>
      {dark ? <SunIcon /> : <MoonIcon />}
    </Button>
  )
}
