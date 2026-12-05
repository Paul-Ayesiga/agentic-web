import { ChevronDownIcon, CoffeeIcon, LockIcon, MapPinIcon } from "lucide-react"
import type { ReactNode } from "react"

import { FieldError } from "@tradebridge/ui/components/field"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@tradebridge/ui/components/input-group"
import { DatePicker } from "@tradebridge/ui/kit/date-picker/date-picker"
import { ChoiceCards } from "@tradebridge/ui/kit/fields/choice-cards"
import { Segmented } from "@tradebridge/ui/kit/fields/segmented"
import { formatDate, formatNumber } from "@tradebridge/ui/lib/format"

import { core } from "@/lib/core"

import type { Draft } from "./useBrief"

const DESTINATIONS = core.DESTINATIONS.map((d) => ({ value: d.id, title: d.city, icon: MapPinIcon, description: d.country }))
const COMMODITY_WORDS: Record<string, [string, string]> = { green_coffee: ["Green beans", "Not roasted yet"], roasted_coffee: ["Roasted beans", "Already roasted"] }
const COMMODITIES = core.COMMODITIES.map((c) => ({ value: c.id, title: COMMODITY_WORDS[c.id]?.[0] ?? c.label, icon: CoffeeIcon, description: COMMODITY_WORDS[c.id]?.[1] ?? "" }))
const HANDLING_WORDS: Record<string, [string, string]> = {
  moisture_protection: ["Keep it dry", "Liners stop the beans getting damp"],
  palletised: ["On pallets", "Bags loaded on wooden pallets"],
  temperature_log: ["Record the temperature", "A small device logs it on the way"],
}
/** The extra care in the visitor's words, as the form says it. */
export const careWords = (id: string, label: string) => HANDLING_WORDS[id]?.[0].toLowerCase() ?? label
const HANDLING = core.HANDLING.map((h) => ({ value: h.id, title: HANDLING_WORDS[h.id]?.[0] ?? h.label, description: HANDLING_WORDS[h.id]?.[1] ?? "" }))

const VALUE_CURRENCIES = [
  { value: "UGX", label: "UGX" },
  { value: "KES", label: "KES" },
  { value: "USD", label: "USD" },
]

/** One question: a plain heading, an optional hint, and its answer. */
function Question({ id, title, hint, children }: { id: string; title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <h3 id={id} className="text-base font-semibold">{title}</h3>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

// Bags as people count them; the brief keeps kilograms. Two decimals, so a typed 1.25 stays 1.25.
const bagsOf = (kg: number | "") => (kg === "" ? "" : String(Math.round((kg / core.BAG_KG) * 100) / 100))

/** The shipment as four plain questions, with the extras folded away. Every edit is checked at once. */
export function BriefForm({ draft, issues, onChange }: { draft: Draft; issues: { field: string; reason: string }[]; onChange: (changes: Partial<Draft>) => void }) {
  const today = core.todayIso()
  const lastDay = core.addDays(today, core.MAX_DAYS_AHEAD)
  const errorFor = (field: string) => issues.find((i) => i.field === field)?.reason
  const valueCurrency = draft.declaredValueCurrency ?? "USD"
  const digits = core.RATES[valueCurrency as keyof typeof core.RATES]?.digits ?? 2
  const amount = draft.declaredValueMinor === null ? "" : String(draft.declaredValueMinor / 10 ** digits)
  const extras = draft.handling.length + (draft.declaredValueMinor === null ? 0 : 1)
  const setKg = (value: string, perUnit: number) => onChange({ quantityKg: value === "" ? "" : Math.round(Number(value) * perUnit * 100) / 100 })

  return (
    <form className="flex min-w-0 flex-col gap-7" onSubmit={(event) => event.preventDefault()}>
      <div className="grid min-w-0 gap-7 lg:grid-cols-2">
        <Question id="q-destination" title="Where is it going?" hint={`From ${core.ORIGIN.city}, ${core.ORIGIN.country}.`}>
          <ChoiceCards aria-labelledby="q-destination" columns={2} options={DESTINATIONS} value={draft.destination} onValueChange={(destination) => onChange({ destination })} />
          {errorFor("destination") && <FieldError>{errorFor("destination")}</FieldError>}
        </Question>

        <Question id="q-commodity" title="What kind of coffee?" hint="In bags.">
          <ChoiceCards aria-labelledby="q-commodity" columns={2} options={COMMODITIES} value={draft.commodity} onValueChange={(commodity) => onChange({ commodity })} />
          {errorFor("commodity") && <FieldError>{errorFor("commodity")}</FieldError>}
        </Question>

        <Question id="q-quantity" title="How much?" hint={`A bag is ${core.BAG_KG} kg. Up to ${formatNumber(core.MAX_KG)} kg.`}>
          <div className="grid min-w-0 grid-cols-[1fr_auto_1fr] items-center gap-2" data-invalid={errorFor("quantityKg") ? true : undefined}>
            <InputGroup>
              <InputGroupInput aria-label="How many bags" aria-invalid={errorFor("quantityKg") ? true : undefined} type="number" inputMode="decimal" min={0} step="any"
                value={bagsOf(draft.quantityKg)} onChange={(e) => setKg(e.target.value, core.BAG_KG)} />
              <InputGroupAddon align="inline-end"><InputGroupText>bags</InputGroupText></InputGroupAddon>
            </InputGroup>
            <span aria-hidden className="text-sm text-muted-foreground">=</span>
            <InputGroup>
              <InputGroupInput aria-label="How many kilograms" aria-invalid={errorFor("quantityKg") ? true : undefined} type="number" inputMode="decimal" min={0} step="any"
                value={draft.quantityKg} onChange={(e) => setKg(e.target.value, 1)} />
              <InputGroupAddon align="inline-end"><InputGroupText>kg</InputGroupText></InputGroupAddon>
            </InputGroup>
          </div>
          {errorFor("quantityKg") && <FieldError>{errorFor("quantityKg")}</FieldError>}
        </Question>

        <Question id="q-date" title="When does it leave?" hint={`Any day up to ${formatDate(lastDay)}.`}>
          <DatePicker id="ship-date" value={draft.shipDate} min={today} max={lastDay} timeZone={core.TIME_ZONE} invalid={Boolean(errorFor("shipDate"))} onChange={(shipDate) => onChange({ shipDate })} />
          {errorFor("shipDate") && <FieldError>{errorFor("shipDate")}</FieldError>}
        </Question>
      </div>

      <details className="group rounded-xl border" open={Boolean(errorFor("handling") || errorFor("declaredValueMinor")) || undefined}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
          <span>More details <span className="font-normal text-muted-foreground">(optional{extras ? `, ${extras} filled in` : ""})</span></span>
          <ChevronDownIcon aria-hidden className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <div className="grid min-w-0 gap-7 border-t p-4 lg:grid-cols-2">
          <Question id="q-handling" title="Does it need extra care?">
            <ChoiceCards multiple aria-labelledby="q-handling" columns={1} options={HANDLING} value={draft.handling} onValueChange={(handling) => onChange({ handling })} />
            {errorFor("handling") && <FieldError>{errorFor("handling")}</FieldError>}
          </Question>

          <Question id="q-value" title="What is the coffee worth?" hint={<span className="inline-flex items-center gap-1.5"><LockIcon aria-hidden className="size-3.5 shrink-0" /> Private. Only used in your summary; never sent to anyone.</span>}>
            <div className="flex min-w-0 flex-col gap-2">
              <Segmented
                size="sm"
                aria-label="The value's currency"
                options={VALUE_CURRENCIES}
                value={valueCurrency}
                // Same amount, new currency: the visitor changes the unit, then types the figure.
                onValueChange={(code) => onChange({ declaredValueCurrency: code, declaredValueMinor: null })}
              />
              <InputGroup>
                <InputGroupAddon><InputGroupText>{valueCurrency}</InputGroupText></InputGroupAddon>
                <InputGroupInput
                  aria-labelledby="q-value"
                  aria-invalid={errorFor("declaredValueMinor") ? true : undefined}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={digits ? "0.01" : "1"}
                  value={amount}
                  onChange={(event) => onChange({ declaredValueMinor: event.target.value === "" ? null : Math.round(Number(event.target.value) * 10 ** digits) })}
                />
              </InputGroup>
              {errorFor("declaredValueMinor") && <FieldError>{errorFor("declaredValueMinor")}</FieldError>}
            </div>
          </Question>
        </div>
      </details>
    </form>
  )
}
