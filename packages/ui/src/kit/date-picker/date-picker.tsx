import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import { CalendarIcon } from "lucide-react"
import { useId, useRef, useState, type KeyboardEvent } from "react"

import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "../../components/input-group"
import { cn } from "../../lib/utils"
import { DatePanel, type DatePreset } from "./date-panel"
import { clamp, formatDayField, formatMonthField, localToday, parseTypedDay, parseTypedMonth, splitDay, splitMonth } from "./dates"

export type { DatePreset }
// Helpers for presets (`value: (today) => addDays(today, 14)`): apps cannot import the .ts module directly.
export { addDays, addMonths, endOfMonth, startOfMonth } from "./dates"

const coarse = () => typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)").matches

/**
 * The date field: a text field you can type into, plus a desk-calendar popover with the leaf
 * for the chosen day beside the month. Typing accepts 24/10/2026, 24 Oct 2026, 2026-10-24 and today/tomorrow/yesterday;
 * a date outside min/max is moved to the nearest allowed day and a note under the field says so.
 *
 * `value` is 'YYYY-MM-DD' ('YYYY-MM' with type="month"), '' when empty. `onChange` fires only when a value is
 * committed: a pick, Enter, or leaving the field.
 *
 * Keyboard (APG date-picker dialog): ArrowDown opens the calendar on the chosen day; arrows move by a day and a week,
 * Home/End to the ends of the week, PageUp/PageDown by a month (Shift: a year), Enter picks, Escape closes.
 */
export function DatePicker({
  value: bound,
  onChange,
  type = "date",
  min,
  max,
  placeholder,
  disabled = false,
  required = false,
  invalid = false,
  size = "default",
  years,
  presets,
  timeZone,
  id,
  "aria-label": ariaLabel,
  className,
}: {
  value: string | null | undefined
  onChange: (value: string) => void
  type?: "date" | "month"
  /** The earliest choosable value, in the field's own format. */
  min?: string
  max?: string
  placeholder?: string
  disabled?: boolean
  /** Hides Clear, and an emptied field goes back to its value. */
  required?: boolean
  /** Draws the error border; pair it with your own message. */
  invalid?: boolean
  /** sm: the 32px control for toolbars and table rows. */
  size?: "sm" | "default"
  /** First and last year in the year list. Defaults to min/max, else a wide span. */
  years?: [number, number]
  presets?: DatePreset[]
  /** The IANA zone whose clock decides "today" (typed "today", the Today button, presets). Default: the browser's. */
  timeZone?: string
  /** Goes on the text field, so a <label htmlFor> names it. */
  id?: string
  "aria-label"?: string
  className?: string
}) {
  const value = bound ?? ""
  const monthMode = type === "month"
  const show = (v: string) => (monthMode ? formatMonthField(v) : formatDayField(v))
  const parse = (t: string) => (monthMode ? parseTypedMonth(t) : parseTypedDay(t, localToday(new Date(), timeZone), { min, max }))

  const uid = useId()
  const [panelId, noteId] = [`${uid}-panel`, `${uid}-note`]
  const field = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const focusInside = useRef(false)

  const [draft, setDraft] = useState<string | null>(null) // null: not editing, the field shows the value
  // The note is about one value: a form reset or a new record must not keep '“abc” is not a date' under it.
  const [note, setNote] = useState({ text: "", about: "" })
  const [open, setOpen] = useState(false)
  const [cursor, setCursor] = useState("")
  const [today, setToday] = useState(() => localToday(new Date(), timeZone))
  const touch = coarse()

  const say = (text: string, about: string) => setNote({ text, about })
  const shownNote = note.about === value ? note.text : ""

  const commit = (v: string) => (setDraft(null), v !== value && onChange(v))

  function commitTyped() {
    if (draft === null) return
    const text = draft.trim()
    setDraft(null)
    if (text === show(value)) return
    const what = monthMode ? "month" : "date"
    if (!text) {
      if (required) say(`A ${what} is required here.`, value)
      else commit("")
      return
    }
    const parsed = parse(text)
    if (!parsed) return say(`“${text}” is not a ${what}: type it like ${monthMode ? "10/2026" : "24/10/2026"}.`, value)
    const legal = clamp(parsed, min, max)
    if (legal !== parsed) say(`Moved to ${show(legal)}, the ${legal === min ? "earliest" : "latest"} allowed here.`, legal)
    commit(legal)
  }

  function openPanel(inside: boolean) {
    if (disabled) return
    if (open) {
      if (inside) popup.current?.querySelector<HTMLElement>('[role="grid"] [tabindex="0"]')?.focus()
      return
    }
    const now = localToday(new Date(), timeZone)
    const fallback = monthMode ? now.slice(0, 7) : now
    const ok = monthMode ? splitMonth(value) : splitDay(value)
    setToday(now)
    setNote({ text: "", about: "" })
    setCursor(clamp(ok ? value : fallback, min, max))
    focusInside.current = inside
    setOpen(true)
  }

  const close = (refocus = true) => (setOpen(false), refocus && input.current?.focus())

  function onFieldKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || (e.key === "ArrowUp" && e.altKey)) {
      e.preventDefault()
      commitTyped()
      openPanel(true)
    } else if (e.key === "Enter") {
      commitTyped()
      // Closed, Enter goes on to submit the form as it did from a native field; open, it belongs to this control.
      if (open) {
        e.preventDefault()
        close(false)
      }
    } else if (e.key === "Escape" && !open && draft !== null) {
      // Escape belongs to the innermost layer: undo the typing before a dialog behind closes.
      e.stopPropagation()
      setDraft(null)
    } else if (e.key === "Tab" && open) close(false)
  }

  const onInput = (text: string) => {
    setDraft(text)
    setNote({ text: "", about: "" })
    // With the calendar open, it follows the typing: a whole date typed turns the page to its month.
    const typed = open ? parse(text) : null
    if (typed) setCursor(clamp(typed, min, max))
  }

  const pick = (v: string) => (commit(v), close())

  return (
    <div className={cn("relative w-full min-w-0", className)}>
      <PopoverPrimitive.Root
        open={open}
        onOpenChange={(next, details) => {
          // A click on the field itself belongs to the field: the text keeps the caret, the button toggles.
          if (!next && details.reason === "outside-press" && field.current?.contains(details.event.target as Node)) return
          setOpen(next)
        }}
      >
        <InputGroup ref={field} className={cn(size === "sm" && "h-8", open && "border-ring ring-3 ring-ring/50")}>
          <InputGroupInput
            id={id}
            ref={input}
            type="text"
            autoComplete="off"
            spellCheck={false}
            className="h-full tabular"
            value={draft ?? show(value)}
            placeholder={placeholder ?? (monthMode ? "mm/yyyy" : "dd/mm/yyyy")}
            disabled={disabled}
            // A phone gets a read-only field: a keyboard would rise over the very calendar meant to help.
            readOnly={touch || undefined}
            role="combobox"
            aria-haspopup="dialog"
            aria-autocomplete="none"
            aria-expanded={open}
            aria-controls={open ? panelId : undefined}
            aria-label={ariaLabel}
            aria-invalid={invalid || undefined}
            aria-required={required || undefined}
            aria-describedby={shownNote ? noteId : undefined}
            onChange={(e) => onInput(e.target.value)}
            onBlur={commitTyped}
            onKeyDown={onFieldKey}
            // A click on the text opens the calendar but leaves the caret: someone typing is not interrupted.
            onClick={() => !open && openPanel(touch)}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-xs"
              tabIndex={-1}
              disabled={disabled}
              aria-label={monthMode ? "Choose a month" : "Choose a date"}
              className={cn(open && "bg-secondary text-primary")}
              onClick={() => {
                if (open) return close()
                commitTyped()
                openPanel(true)
              }}
            >
              <CalendarIcon />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Positioner anchor={field} side="bottom" align="start" sideOffset={4} className="isolate z-50">
            <PopoverPrimitive.Popup
              ref={popup}
              id={panelId}
              aria-label={`${monthMode ? "Choose a month" : "Choose a date"}${ariaLabel ? `: ${ariaLabel}` : ""}`}
              initialFocus={() => (focusInside.current ? (popup.current?.querySelector<HTMLElement>('[role="grid"] [tabindex="0"]') ?? true) : false)}
              finalFocus={input}
              className="max-w-(--available-width) origin-(--transform-origin) overflow-hidden rounded-xl bg-popover text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden duration-100 data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-top-1 data-closed:animate-out data-closed:fade-out-0 motion-reduce:animate-none"
            >
              <DatePanel
                monthMode={monthMode}
                value={value}
                cursor={cursor}
                onCursor={setCursor}
                today={today}
                min={min}
                max={max}
                years={years}
                presets={presets}
                required={required}
                onPick={pick}
                onClear={() => pick("")}
                onDone={() => close()}
              />
            </PopoverPrimitive.Popup>
          </PopoverPrimitive.Positioner>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
      <div id={noteId} aria-live="polite" className={cn("text-xs text-warning-foreground", shownNote && "mt-1")}>
        {shownNote}
      </div>
    </div>
  )
}
