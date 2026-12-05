import { CoffeeIcon, LockIcon, MapPinIcon } from "lucide-react"
import type { ReactNode } from "react"

import { FieldDescription, FieldError } from "@tradebridge/ui/components/field"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@tradebridge/ui/components/input-group"
import { Separator } from "@tradebridge/ui/components/separator"
import { DatePicker } from "@tradebridge/ui/kit/date-picker/date-picker"
import { ChoiceCards } from "@tradebridge/ui/kit/fields/choice-cards"
import { Segmented } from "@tradebridge/ui/kit/fields/segmented"
import { formatDate, formatNumber } from "@tradebridge/ui/lib/format"

import { core } from "@/lib/core"

import type { Draft } from "./useBrief"

const DESTINATIONS = core.DESTINATIONS.map((d) => ({ value: d.id, title: d.city, icon: MapPinIcon, description: `${d.country} · from ${core.ORIGIN.city}` }))
const COMMODITY_WORDS: Record<string, string> = { green_coffee: "Unroasted beans, in bags", roasted_coffee: "Roasted beans, in bags" }
const COMMODITIES = core.COMMODITIES.map((c) => ({ value: c.id, title: c.label, icon: CoffeeIcon, description: COMMODITY_WORDS[c.id] ?? "" }))
const HANDLING_WORDS: Record<string, [string, string]> = {
  moisture_protection: ["Moisture protection", "Liners keep the beans dry on the way"],
  palletised: ["Palletised loading", "Bags loaded on pallets"],
  temperature_log: ["Temperature log", "A small device records the temperature"],
}
const HANDLING = core.HANDLING.map((h) => ({ value: h.id, title: HANDLING_WORDS[h.id]?.[0] ?? h.label, description: HANDLING_WORDS[h.id]?.[1] ?? "" }))

const VALUE_CURRENCIES = [
  { value: "UGX", label: "UGX" },
  { value: "KES", label: "KES" },
  { value: "USD", label: "USD" },
]

/** One question of the brief: a number, the question in plain words, and its answer. */
function Question({ n, id, title, hint, children }: { n: number; id: string; title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-4">
      <div className="flex items-start gap-3">
        <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">{n}</span>
        <div className="flex min-w-0 flex-col gap-1 pt-1">
          <h3 id={id} className="text-lg font-semibold">{title}</h3>
          {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-3 sm:pl-11">{children}</div>
    </section>
  )
}

/** The trade brief as six plain questions. Every edit is checked at once; a problem shows under its question. */
export function BriefForm({ draft, issues, onChange }: { draft: Draft; issues: { field: string; reason: string }[]; onChange: (changes: Partial<Draft>) => void }) {
  const today = core.todayIso()
  const lastDay = core.addDays(today, core.MAX_DAYS_AHEAD)
  const errorFor = (field: string) => issues.find((i) => i.field === field)?.reason
  const kg = Number(draft.quantityKg)
  const valueCurrency = draft.declaredValueCurrency ?? "USD"
  const digits = core.RATES[valueCurrency as keyof typeof core.RATES]?.digits ?? 2
  const amount = draft.declaredValueMinor === null ? "" : String(draft.declaredValueMinor / 10 ** digits)
  return (
    <form className="flex min-w-0 flex-col gap-8" onSubmit={(event) => event.preventDefault()}>
      <Question n={1} id="q-destination" title="Where is the coffee going?" hint={`It leaves from ${core.ORIGIN.city}, ${core.ORIGIN.country}.`}>
        <ChoiceCards aria-labelledby="q-destination" columns={2} options={DESTINATIONS} value={draft.destination} onValueChange={(destination) => onChange({ destination })} />
        {errorFor("destination") && <FieldError>{errorFor("destination")}</FieldError>}
      </Question>

      <Separator />

      <Question n={2} id="q-commodity" title="What is it?">
        <ChoiceCards aria-labelledby="q-commodity" columns={2} options={COMMODITIES} value={draft.commodity} onValueChange={(commodity) => onChange({ commodity })} />
        {errorFor("commodity") && <FieldError>{errorFor("commodity")}</FieldError>}
      </Question>

      <Separator />

      <Question n={3} id="q-quantity" title="How much?">
        <div className="flex min-w-0 flex-col gap-2 sm:max-w-xs" data-invalid={errorFor("quantityKg") ? true : undefined}>
          <InputGroup>
            <InputGroupInput
              aria-labelledby="q-quantity"
              aria-describedby="quantity-hint"
              aria-invalid={errorFor("quantityKg") ? true : undefined}
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={draft.quantityKg}
              onChange={(event) => onChange({ quantityKg: event.target.value === "" ? "" : Number(event.target.value) })}
            />
            <InputGroupAddon align="inline-end"><InputGroupText>kg</InputGroupText></InputGroupAddon>
          </InputGroup>
          <FieldDescription id="quantity-hint">
            {Number.isFinite(kg) && kg > 0 ? `About ${formatNumber(Math.round((kg / core.BAG_KG) * 10) / 10)} bags of ${core.BAG_KG} kg. ` : ""}Up to {formatNumber(core.MAX_KG)} kg.
          </FieldDescription>
          {errorFor("quantityKg") && <FieldError>{errorFor("quantityKg")}</FieldError>}
        </div>
      </Question>

      <Separator />

      <Question n={4} id="q-date" title="When does it leave?" hint={`Any day from today to ${formatDate(lastDay)}, East Africa Time.`}>
        <div className="flex min-w-0 flex-col gap-2 sm:max-w-xs">
          <DatePicker id="ship-date" value={draft.shipDate} min={today} max={lastDay} timeZone={core.TIME_ZONE} invalid={Boolean(errorFor("shipDate"))} onChange={(shipDate) => onChange({ shipDate })} />
          {errorFor("shipDate") && <FieldError>{errorFor("shipDate")}</FieldError>}
        </div>
      </Question>

      <Separator />

      <Question n={5} id="q-handling" title="Does it need extra care?" hint="Optional. Pick any that apply.">
        <ChoiceCards multiple aria-labelledby="q-handling" columns={1} options={HANDLING} value={draft.handling} onValueChange={(handling) => onChange({ handling })} />
        {errorFor("handling") && <FieldError>{errorFor("handling")}</FieldError>}
      </Question>

      <Separator />

      <Question n={6} id="q-value" title="What is it worth?" hint={<span className="inline-flex items-center gap-1.5"><LockIcon aria-hidden className="size-3.5" /> Optional and private: it stays on this Desk and is never sent to a partner site.</span>}>
        <div className="flex min-w-0 flex-col gap-2 sm:max-w-xs">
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
    </form>
  )
}
