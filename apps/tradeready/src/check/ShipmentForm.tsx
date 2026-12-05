import { CoffeeIcon, GlobeIcon, MapPinIcon } from "lucide-react"
import type { ReactNode } from "react"

import { FieldDescription } from "@tradebridge/ui/components/field"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@tradebridge/ui/components/input-group"
import { Separator } from "@tradebridge/ui/components/separator"
import { DatePicker } from "@tradebridge/ui/kit/date-picker/date-picker"
import { ChoiceCards } from "@tradebridge/ui/kit/fields/choice-cards"
import { Segmented } from "@tradebridge/ui/kit/fields/segmented"
import { formatDate, formatNumber } from "@tradebridge/ui/lib/format"

import type { Answer } from "@/genui/schemas"
import { core } from "@/lib/core"

import type { Shipment } from "./useChecklist"

const MARKETS = core.MARKETS.map((m) => ({ value: m.city, title: m.city, icon: MapPinIcon, description: `${m.country} · from Kampala` }))
const COMMODITY_WORDS: Record<string, string> = { green_coffee: "Unroasted beans, in bags", roasted_coffee: "Roasted beans, in bags" }
const COMMODITIES = core.COMMODITIES.map((c) => ({ value: c.id, title: c.label, icon: CoffeeIcon, description: COMMODITY_WORDS[c.id] ?? "" }))
const SELL_TO = core.SELL_TO.map((t) => ({ value: t.id, title: t.country, icon: t.id === "kenya" ? MapPinIcon : GlobeIcon, description: t.id === "kenya" ? "Sold in Kenya" : "Ships on from Kenya · demo papers" }))
const VALUE_OPTIONS = [
  { value: "yes", label: "USD 2,000 or less" },
  { value: "no", label: "More" },
  { value: "not_sure", label: "Not sure" },
] as const

function Question({ n, id, title, hint, children }: { n: number; id: string; title: string; hint?: ReactNode; children: ReactNode }) {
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

/** The shipment as plain questions. The value is asked only as a yes or no, and stays on this page. */
export function ShipmentForm({ shipment, onChange }: { shipment: Shipment; onChange: (changes: Partial<Shipment>) => void }) {
  const today = core.todayIso()
  const lastDay = core.addDays(today, core.MAX_DAYS_AHEAD)
  const kg = Number(shipment.quantityKg)
  return (
    <form className="flex min-w-0 flex-col gap-8" onSubmit={(event) => event.preventDefault()}>
      <Question n={1} id="q-market" title="Where is it going?" hint="It leaves from Kampala, Uganda, by road.">
        <ChoiceCards aria-labelledby="q-market" columns={2} options={MARKETS} value={shipment.destination} onValueChange={(destination) => onChange({ destination })} />
      </Question>

      <Separator />

      <Question n={2} id="q-sell-to" title="Where is the buyer?" hint="A buyer abroad takes the coffee in Kenya and ships it on. Those extra papers are demo examples.">
        <ChoiceCards aria-labelledby="q-sell-to" columns={3} options={SELL_TO} value={shipment.sellingTo} onValueChange={(sellingTo) => onChange({ sellingTo })} />
      </Question>

      <Separator />

      <Question n={3} id="q-commodity" title="What is it?">
        <ChoiceCards aria-labelledby="q-commodity" columns={2} options={COMMODITIES} value={shipment.commodity} onValueChange={(commodity) => onChange({ commodity })} />
      </Question>

      <Separator />

      <Question n={4} id="q-quantity" title="How much?">
        <div className="flex min-w-0 flex-col gap-2 sm:max-w-xs">
          <InputGroup>
            <InputGroupInput
              aria-labelledby="q-quantity"
              aria-describedby="quantity-hint"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={shipment.quantityKg}
              onChange={(event) => onChange({ quantityKg: event.target.value === "" ? "" : Number(event.target.value) })}
            />
            <InputGroupAddon align="inline-end"><InputGroupText>kg</InputGroupText></InputGroupAddon>
          </InputGroup>
          <FieldDescription id="quantity-hint">
            {Number.isFinite(kg) && kg > 0 ? `About ${formatNumber(Math.round((kg / core.BAG_KG) * 10) / 10)} bags of ${core.BAG_KG} kg. ` : ""}Up to {formatNumber(core.MAX_KG)} kg.
          </FieldDescription>
        </div>
      </Question>

      <Separator />

      <Question n={5} id="q-date" title="When does it leave?" hint={`Optional: it shows how many days you have. Any day from today to ${formatDate(lastDay)}, East Africa Time.`}>
        <div className="flex min-w-0 flex-col gap-2 sm:max-w-xs">
          <DatePicker id="ship-date" value={shipment.shipDate} min={today} max={lastDay} timeZone={core.TIME_ZONE} onChange={(shipDate) => onChange({ shipDate })} />
        </div>
      </Question>

      <Separator />

      <Question n={6} id="q-value" title="What is it worth?" hint="It decides which certificate of origin applies. Only your answer is used, and it stays on this page.">
        <Segmented
          aria-labelledby="q-value"
          options={VALUE_OPTIONS}
          value={shipment.answers.value_at_most_usd_2000 ?? "not_sure"}
          onValueChange={(value: Answer) => onChange({ answers: { ...shipment.answers, value_at_most_usd_2000: value } })}
        />
      </Question>
    </form>
  )
}
