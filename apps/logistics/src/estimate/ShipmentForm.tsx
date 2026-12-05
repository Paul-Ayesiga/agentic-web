import { ArrowDownIcon, CoffeeIcon, MapPinIcon, PackageIcon } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@tradebridge/ui/components/button"
import { FieldDescription, FieldError } from "@tradebridge/ui/components/field"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@tradebridge/ui/components/input-group"
import { Separator } from "@tradebridge/ui/components/separator"
import { DatePicker } from "@tradebridge/ui/kit/date-picker/date-picker"
import { ChoiceCards } from "@tradebridge/ui/kit/fields/choice-cards"
import { Segmented } from "@tradebridge/ui/kit/fields/segmented"
import { useMoneyText } from "@tradebridge/ui/kit/currency"
import { formatDate, formatNumber } from "@tradebridge/ui/lib/format"

import type { Refusal } from "@/genui/schemas"
import { core } from "@/lib/core"

import { BAG_KG, weightKg, type ShipmentInput } from "./useShipment"

type Service = { mode: string; transitDays: { min: number; max: number } }

const DESTINATIONS = core.getRouteCatalog().routes.map((route: { destination: string; services: Service[] }) => {
  const fastest = Math.min(...route.services.map((s) => s.transitDays.min))
  const slowest = Math.max(...route.services.map((s) => s.transitDays.max))
  const air = route.services.some((s) => s.mode === "air")
  return { value: route.destination, title: route.destination, icon: MapPinIcon, description: `${air ? "By road or air" : "By road"} · ${fastest} to ${slowest} days` }
})
const COMMODITY_WORDS: Record<string, { title: string; description: string }> = {
  green_coffee: { title: "Green coffee beans", description: "Unroasted beans, packed in bags" },
  roasted_coffee: { title: "Roasted coffee", description: "Roasted beans, packed in bags" },
}
const COMMODITIES = core.COMMODITIES.map((c) => ({ value: c.id, icon: CoffeeIcon, ...(COMMODITY_WORDS[c.id] ?? { title: c.label }) }))
const HANDLING_WORDS: Record<string, string> = {
  moisture_protection: "Liners keep the beans dry on the way",
  palletised: "Bags loaded on pallets for faster handling",
  temperature_log: "A small device records the temperature on the trip",
}
const handlingOptions = (money: (minor: number, currency: string) => string) => core.HANDLING.map((h) => ({
  value: h.id,
  title: h.label,
  description: `${HANDLING_WORDS[h.id] ?? ""} · adds ${h.perKgMinor ? `${money(h.perKgMinor, core.CURRENCY)} per kg` : money(h.flatMinor, core.CURRENCY)}`,
}))
const UNITS = [
  { value: "bags" as const, label: `Bags (${BAG_KG} kg)` },
  { value: "kg" as const, label: "Kilograms" },
]

/** One question of the form: a number, the question in plain words, and its answer. */
function Question({ n, id, title, hint, children }: { n: number; id: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-4">
      <div className="flex items-start gap-3">
        <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">{n}</span>
        <div className="flex min-w-0 flex-col gap-1 pt-1">
          <h2 id={id} className="text-lg font-semibold">{title}</h2>
          {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-3 sm:pl-11">{children}</div>
    </section>
  )
}

/** The shipment, asked as five plain questions. Every answer re-estimates; a refused answer says why, in red. */
export function ShipmentForm({ input, error, onChange }: { input: ShipmentInput; error: Refusal | null; onChange: (changes: Partial<ShipmentInput>) => void }) {
  const money = useMoneyText()
  const today = core.todayIso()
  const lastDay = core.addDays(today, core.MAX_DAYS_AHEAD)
  const errorFor = (field: string) => (error?.field === field ? error.reason : undefined)
  const routeError = errorFor("origin") ?? errorFor("destination")
  const kg = weightKg(input)
  return (
    <form className="flex min-w-0 flex-col gap-8" onSubmit={(event) => event.preventDefault()}>
      <Question n={1} id="q-destination" title="Where is your coffee going?" hint={`It leaves from ${input.origin}.`}>
        <ChoiceCards aria-labelledby="q-destination" columns={2} options={DESTINATIONS} value={input.destination} onValueChange={(destination) => onChange({ destination })} />
        {routeError && <FieldError>{routeError}</FieldError>}
      </Question>

      <Separator />

      <Question n={2} id="q-commodity" title="What are you sending?">
        <ChoiceCards aria-labelledby="q-commodity" columns={2} options={COMMODITIES} value={input.commodity} onValueChange={(commodity) => onChange({ commodity })} />
        {errorFor("commodity") && <FieldError>{errorFor("commodity")}</FieldError>}
      </Question>

      <Separator />

      <Question n={3} id="q-weight" title="How much are you sending?">
        <Segmented aria-label="Count the weight in" value={input.weightUnit} options={UNITS} onValueChange={(weightUnit) => onChange({ weightUnit })} className="w-fit" />
        <div className="flex min-w-0 flex-col gap-2 sm:max-w-xs" data-invalid={errorFor("weightKg") ? true : undefined}>
          <InputGroup>
            <InputGroupInput
              aria-labelledby="q-weight"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={input.weight}
              aria-invalid={errorFor("weightKg") ? true : undefined}
              aria-describedby="weight-hint"
              onChange={(event) => onChange({ weight: event.target.value })}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupText>{input.weightUnit === "bags" ? "bags" : "kg"}</InputGroupText>
            </InputGroupAddon>
          </InputGroup>
          <FieldDescription id="weight-hint">
            {input.weightUnit === "bags" && Number.isFinite(kg) && kg > 0 ? `That is ${formatNumber(kg)} kg. ` : ""}
            Up to {formatNumber(core.MAX_WEIGHT_KG)} kg.
          </FieldDescription>
          {errorFor("weightKg") && <FieldError>{errorFor("weightKg")}</FieldError>}
        </div>
      </Question>

      <Separator />

      <Question n={4} id="q-date" title="When should it leave?" hint={`Any day from today to ${formatDate(lastDay)}. Days follow East Africa Time, the time in Kampala and Nairobi.`}>
        <div className="flex min-w-0 flex-col gap-2 sm:max-w-xs">
          <DatePicker id="ship-date" value={input.shipDate} min={today} max={lastDay} timeZone={core.TIME_ZONE} invalid={Boolean(errorFor("shipDate"))} onChange={(shipDate) => onChange({ shipDate })} />
          {errorFor("shipDate") && <FieldError>{errorFor("shipDate")}</FieldError>}
        </div>
      </Question>

      <Separator />

      <Question n={5} id="q-handling" title="Does it need extra care?" hint="Optional. Pick any that apply.">
        <ChoiceCards multiple aria-labelledby="q-handling" columns={1} options={handlingOptions(money)} value={input.handling} onValueChange={(handling) => onChange({ handling })} />
        {errorFor("handling") && <FieldError>{errorFor("handling")}</FieldError>}
      </Question>

      <Button type="button" size="lg" className="w-full sm:w-fit" onClick={() => document.getElementById("estimate")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
        <PackageIcon aria-hidden /> See my estimate <ArrowDownIcon aria-hidden />
      </Button>
    </form>
  )
}
