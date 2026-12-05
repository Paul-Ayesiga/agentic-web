import { CoffeeIcon, MapPinIcon } from "lucide-react"
import type { ReactNode } from "react"

import { FieldDescription } from "@tradebridge/ui/components/field"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@tradebridge/ui/components/input-group"
import { Separator } from "@tradebridge/ui/components/separator"
import { DatePicker } from "@tradebridge/ui/kit/date-picker/date-picker"
import { ChoiceCards } from "@tradebridge/ui/kit/fields/choice-cards"
import { formatDate, formatNumber } from "@tradebridge/ui/lib/format"

import { core } from "@/lib/core"

import type { Lot } from "./useSearch"

const MARKETS = core.MARKETS.map((m) => ({ value: m.city, title: m.city, icon: MapPinIcon, description: `${m.country} · sample buyers` }))
const COMMODITY_WORDS: Record<string, string> = { green_coffee: "Unroasted beans, in bags", roasted_coffee: "Roasted beans, in bags" }
const COMMODITIES = core.COMMODITIES.map((c) => ({ value: c.id, title: c.label, icon: CoffeeIcon, description: COMMODITY_WORDS[c.id] ?? "" }))
const HANDLING_WORDS: Record<string, [string, string]> = {
  moisture_protection: ["Moisture protection", "Liners keep the beans dry on the way"],
  palletised: ["Palletised loading", "Bags loaded on pallets"],
  temperature_log: ["Temperature log", "A small device records the temperature"],
}
const HANDLING = core.HANDLING.map((h) => ({ value: h.id, title: HANDLING_WORDS[h.id]?.[0] ?? h.label, description: HANDLING_WORDS[h.id]?.[1] ?? "" }))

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

/** The lot as plain questions. The first three find buyers; the last two only go into an RFQ draft. */
export function LotForm({ lot, onChange }: { lot: Lot; onChange: (changes: Partial<Lot>) => void }) {
  const today = core.todayIso()
  const lastDay = core.addDays(today, core.MAX_DAYS_AHEAD)
  const kg = Number(lot.quantityKg)
  return (
    <form className="flex min-w-0 flex-col gap-8" onSubmit={(event) => event.preventDefault()}>
      <Question n={1} id="q-market" title="Where would you sell it?" hint="Delivered from Kampala, Uganda.">
        <ChoiceCards aria-labelledby="q-market" columns={2} options={MARKETS} value={lot.destination} onValueChange={(destination) => onChange({ destination, buyerId: null })} />
      </Question>

      <Separator />

      <Question n={2} id="q-commodity" title="What is it?">
        <ChoiceCards aria-labelledby="q-commodity" columns={2} options={COMMODITIES} value={lot.commodity} onValueChange={(commodity) => onChange({ commodity, buyerId: null })} />
      </Question>

      <Separator />

      <Question n={3} id="q-quantity" title="How much?">
        <div className="flex min-w-0 flex-col gap-2 sm:max-w-xs">
          <InputGroup>
            <InputGroupInput
              aria-labelledby="q-quantity"
              aria-describedby="quantity-hint"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={lot.quantityKg}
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

      <Question n={4} id="q-date" title="When is it ready to leave?" hint={`Only used in an RFQ draft. Any day from today to ${formatDate(lastDay)}, East Africa Time.`}>
        <div className="flex min-w-0 flex-col gap-2 sm:max-w-xs">
          <DatePicker id="ship-date" value={lot.shipDate} min={today} max={lastDay} timeZone={core.TIME_ZONE} onChange={(shipDate) => onChange({ shipDate })} />
        </div>
      </Question>

      <Separator />

      <Question n={5} id="q-handling" title="Any extra care?" hint="Optional. Only used in an RFQ draft.">
        <ChoiceCards multiple aria-labelledby="q-handling" columns={1} options={HANDLING} value={lot.handling} onValueChange={(handling) => onChange({ handling })} />
      </Question>
    </form>
  )
}
