// TradeBridge Desk: business rules and the trade brief. The Desk works for Nile Bean Co-op, a fictional coffee
// co-operative in Kampala: synthetic demonstration data for the TradeBridge prototype, not real trade.
// The page (src/lib/core.ts), the site actions and the Node tests all import this file by the same URL, so the page
// and the agent's actions share one copy of the brief.

export const DEMO_NOTICE = "FICTIONAL DEMO BUSINESS — SAMPLE DATA, NOTHING IS BOOKED OR SENT";
export const CURRENCY = "USD";
/** Ugandan coffee is traded in 60 kg bags. */
export const BAG_KG = 60;
export const MAX_KG = 20000;
export const MAX_DAYS_AHEAD = 90;
// Dates follow East Africa Time, where the co-op and the demo corridor are.
export const TIME_ZONE = "Africa/Nairobi";

/**
 * Official reference rates, units per US dollar, for the declared value only: it may be given in Uganda or Kenya
 * shillings, and TradeReady's certificate-of-origin line names a limit in US dollars. Each is its own central bank's
 * published rate, read 2026-12-05; the same figures as packages/ui/src/lib/fx.ts, which the pages use to show prices.
 */
export const RATE_DATE = "2026-12-04";
export const RATES = {
  USD: { perUsd: 1, digits: 2, source: null },
  UGX: { perUsd: 4285.48, digits: 0, source: "Bank of Uganda" },
  KES: { perUsd: 130.2, digits: 2, source: "Central Bank of Kenya" },
};

/** An amount in minor units of a currency in RATES, as US cents at the reference rate. */
export function toUsdMinor(minor, currency) {
  const rate = RATES[currency];
  return Math.round((minor / 10 ** rate.digits / rate.perUsd) * 100);
}

export const BUSINESS = {
  name: "Nile Bean Co-op",
  location: "Kampala, Uganda",
  kind: "Fictional coffee co-operative in Kampala, Uganda, used to demonstrate TradeBridge. Not a real business.",
};

export const ORIGIN = { city: "Kampala", country: "Uganda", countryCode: "UG" };

export const DESTINATIONS = [
  { id: "nairobi", city: "Nairobi", country: "Kenya", countryCode: "KE", corridorId: "kampala-nairobi" },
  { id: "mombasa", city: "Mombasa", country: "Kenya", countryCode: "KE", corridorId: "kampala-mombasa" },
];

export const COMMODITIES = [
  { id: "green_coffee", label: "Green coffee beans", short: "green coffee" },
  { id: "roasted_coffee", label: "Roasted coffee", short: "roasted coffee" },
];

export const HANDLING = [
  { id: "moisture_protection", label: "moisture protection" },
  { id: "palletised", label: "pallets" },
  { id: "temperature_log", label: "temperature log" },
];

/**
 * The partner sites the Desk asks, each with its exact agent network URL. The same URLs are in tradebridge_desk.hocon
 * (tools, link_labels) and agent-manifest.json (allowed_peers).
 */
export const PARTNERS = [
  {
    id: "logistics",
    name: "TradeBridge Logistics",
    site: "https://tradebridge-logistics.tradebridge-logistics.workers.dev/",
    network: "https://tradebridge-logistics.tradebridge-logistics.workers.dev/tradebridge_logistics",
    tool: "tradebridge_logistics",
    offers: "Illustrative delivery estimates from Kampala to Nairobi and Mombasa, from synthetic demo tariffs",
    ask: "Get delivery prices",
    question: "Get delivery prices for my trade brief.",
  },
  {
    id: "buyers",
    name: "TradeBridge Buyer Exchange",
    site: "https://tradebridge-buyers.tradebridge-logistics.workers.dev/",
    network: "https://tradebridge-buyers.tradebridge-logistics.workers.dev/buyer_exchange",
    tool: "buyer_exchange",
    offers: "Fictional sample buyers, in Kenya and abroad, who take coffee in Nairobi or Mombasa, matched to the lot, with a request for quotation drafted for review and never sent",
    ask: "Find buyers",
    question: "Find buyers for my trade brief and draft an RFQ for the best match.",
  },
  {
    id: "tradeready",
    name: "TradeBridge TradeReady",
    site: "https://tradebridge-tradeready.tradebridge-logistics.workers.dev/",
    network: "https://tradebridge-tradeready.tradebridge-logistics.workers.dev/tradeready_network",
    tool: "tradeready_network",
    offers: "A checklist of the documents and checks to prepare, each line linked to an official Ugandan, Kenyan or EAC source, with unknowns marked. Guidance only, not legal advice",
    ask: "Check my papers",
    question: "Check which documents and checks my trade brief needs, with their official sources.",
  },
];
export const LOGISTICS = PARTNERS[0];
export const BUYERS = PARTNERS[1];
export const TRADEREADY = PARTNERS[2];
/** What the visitor asks to hear from every partner at once. */
export const ASK_ALL = "Ask every partner site about my trade brief: delivery prices, buyers and papers.";

const CAPABILITIES = [
  "Keep one trade brief: where the coffee goes, what it is, how much, when it leaves and any extra care",
  "Check the brief and say what is missing or out of range",
  "Ask TradeBridge Logistics, a partner site, for illustrative delivery prices for the brief, after you agree",
  "Ask TradeBridge Buyer Exchange, a partner site, for fictional sample buyers that match the brief and a draft request for quotation, after you agree",
  "Ask TradeBridge TradeReady, a partner site, for a document readiness checklist linked to official sources, after you agree",
];

const CANNOT_DO = [
  "Contact buyers or send requests for quotes (TradeBridge Buyer Exchange's buyers are fictional, and its RFQs are drafts only)",
  "Take or make payments",
  "Book transport or clear customs (TradeBridge Logistics only gives illustrative estimates)",
  "Give legal or customs advice (TradeBridge TradeReady's checklist is guidance only)",
];

const BRIEF_KEY = "tradebridge-desk-brief";
/** The event the page listens to when the brief changes. */
export const BRIEF_EVENT = "tradebridge:brief";

/** The calendar date in East Africa Time, as YYYY-MM-DD. */
export function todayIso(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** A YYYY-MM-DD calendar date plus a number of days, worked out in UTC so no time zone can shift it. */
export function addDays(iso, days) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function dated(iso) {
  return { date: iso, weekday: new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`)) };
}

const list = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);

/** The plan's demonstration shipment: 500 kg of green coffee from Kampala to Nairobi, a week from today. */
export function exampleBrief(now = new Date()) {
  return { destination: "nairobi", commodity: "green_coffee", quantityKg: 500, shipDate: addDays(todayIso(now), 7), handling: ["moisture_protection"], declaredValueMinor: 9600000, declaredValueCurrency: "UGX" };
}

/** Buyer Exchange's page with this lot filled in, and the buyer an RFQ was drafted to, if any. */
export function buyersLink({ city, commodity, quantityKg, shipDate, handling, buyerId = "" }) {
  const q = new URLSearchParams({ destination: city, commodity, quantityKg: String(quantityKg), shipDate });
  if (handling?.length) q.set("handling", handling.join(","));
  if (buyerId) q.set("buyerId", buyerId);
  return `${BUYERS.site}?${q}`;
}

/** TradeReady's page with this shipment filled in. The visitor answers its questions there; nothing else is sent. */
export function tradereadyLink({ city, commodity, quantityKg, shipDate }) {
  return `${TRADEREADY.site}?${new URLSearchParams({ destination: city, commodity, quantityKg: String(quantityKg), shipDate })}`;
}

/** The partner page's link with this shipment filled in, so the visitor sees the full estimate there. */
export function estimateLink({ city, commodity, weightKg, shipDate, handling }) {
  const q = new URLSearchParams({ destination: city, commodity, weightKg: String(weightKg), shipDate });
  if (handling.length) q.set("handling", handling.join(","));
  return `${LOGISTICS.site}?${q}`;
}

// 2026-02-30 rolls over to March and 2026-13-01 is NaN: both fail the round trip.
function realDate(iso) {
  const date = typeof iso === "string" && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00Z`) : null;
  return !!date && !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === iso;
}

/**
 * Check a brief. Returns every problem at once, so the assistant can ask for all of them in one go.
 *
 * :param input: The brief's fields: destination, commodity, quantityKg, shipDate, handling, declaredValueMinor and
 *   declaredValueCurrency (USD, UGX or KES; USD when left out).
 * :return: {ok: true, brief, partnerRequests, estimateLink} or {ok: false, reason, issues: [{field, reason}]}.
 */
export function validateBrief(input, now = new Date()) {
  const issues = [];
  const issue = (field, reason) => issues.push({ field, reason });
  const destination = DESTINATIONS.find((d) => d.id === String(input?.destination ?? "").trim().toLowerCase());
  if (!destination) issue("destination", `Where it goes is missing or not served. The Desk covers Kampala to ${list(DESTINATIONS.map((d) => d.city))}.`);
  const commodity = COMMODITIES.find((c) => c.id === input?.commodity);
  if (!commodity) issue("commodity", `What it is is missing. Choose ${list(COMMODITIES.map((c) => c.id))}.`);
  const kg = Number(input?.quantityKg);
  if (input?.quantityKg === null || input?.quantityKg === undefined || input?.quantityKg === "") issue("quantityKg", "How much is missing, in kg.");
  else if (!Number.isFinite(kg) || kg <= 0) issue("quantityKg", "The quantity must be a positive number of kg.");
  else if (kg > MAX_KG) issue("quantityKg", `The quantity must be at most ${MAX_KG} kg for this demo.`);
  const today = todayIso(now);
  const lastDay = addDays(today, MAX_DAYS_AHEAD);
  if (!input?.shipDate) issue("shipDate", "When it leaves is missing.");
  else if (!realDate(input.shipDate)) issue("shipDate", "The ship date must be a real date in YYYY-MM-DD form.");
  else if (input.shipDate < today || input.shipDate > lastDay) issue("shipDate", `The ship date must be between ${today} and ${lastDay}.`);
  const handlingIds = input?.handling ?? [];
  const handling = Array.isArray(handlingIds) ? [...new Set(handlingIds)].map((id) => HANDLING.find((h) => h.id === id)) : [undefined];
  if (handling.includes(undefined)) issue("handling", `Extra care must be any of ${list(HANDLING.map((h) => h.id))}.`);
  const value = input?.declaredValueMinor;
  const hasValue = value !== null && value !== undefined && value !== "";
  const valueCurrency = input?.declaredValueCurrency ?? CURRENCY;
  if (!Object.hasOwn(RATES, valueCurrency)) issue("declaredValueCurrency", `The value's currency must be one of ${list(Object.keys(RATES))}.`);
  else if (hasValue && !(Number.isInteger(Number(value)) && Number(value) >= 0)) {
    issue("declaredValueMinor", RATES[valueCurrency].digits ? `The declared value must be a whole number of ${valueCurrency} cents.` : `The declared value must be a whole number of ${valueCurrency}.`);
  }
  // "as const" for TypeScript, so the page can tell the two results apart by ok.
  if (issues.length) return { ok: /** @type {const} */ (false), reason: issues.map((i) => i.reason).join(" "), issues };

  const quantityKg = Math.round(kg * 10) / 10;
  const extras = handling.length ? `, with ${list(handling.map((h) => h.label))}` : "";
  return {
    ok: /** @type {const} */ (true),
    demo: true,
    brief: {
      origin: { ...ORIGIN },
      destination: { city: destination.city, country: destination.country, countryCode: destination.countryCode },
      corridorId: destination.corridorId,
      commodity: commodity.id,
      commodityLabel: commodity.label,
      quantityKg,
      bags: Math.round((quantityKg / BAG_KG) * 10) / 10,
      shipDate: dated(input.shipDate),
      handling: handling.map((h) => ({ id: h.id, label: h.label })),
      // Private: stays on the Desk and is never put in a partner request.
      declaredValue: hasValue ? { minor: Number(value), currency: valueCurrency, private: true } : null,
    },
    // What each partner may see: no business name, buyer or value (linking.md: keep it under 140 characters).
    partnerRequests: {
      [LOGISTICS.tool]: `Estimate delivery: ${quantityKg} kg ${commodity.short}, Kampala to ${destination.city}, leaving ${input.shipDate}${extras}.`,
      [BUYERS.tool]: `Find demo buyers: ${quantityKg} kg ${commodity.short} delivered to ${destination.city}, leaving ${input.shipDate}. Draft an RFQ for the best match.`,
      [TRADEREADY.tool]: `Readiness checklist: ${quantityKg} kg ${commodity.short}, Kampala to ${destination.city}, Kenya, leaving ${input.shipDate}.`,
    },
    estimateLink: estimateLink({ city: destination.city, commodity: commodity.id, weightKg: quantityKg, shipDate: input.shipDate, handling: handling.map((h) => h.id) }),
    buyersLink: buyersLink({ city: destination.city, commodity: commodity.id, quantityKg, shipDate: input.shipDate, handling: handling.map((h) => h.id) }),
    tradereadyLink: tradereadyLink({ city: destination.city, commodity: commodity.id, quantityKg, shipDate: input.shipDate }),
  };
}

// The brief as the visitor last left it, in this browser only. Node has no localStorage, so tests start from the example.
let draft = null;

/** The brief's raw fields, as the form holds them. */
export function currentDraft(now = new Date()) {
  if (draft) return draft;
  try {
    draft = JSON.parse(globalThis.localStorage?.getItem(BRIEF_KEY) ?? "null");
  } catch {
    draft = null;
  }
  draft ??= exampleBrief(now);
  return draft;
}

/** Replace the brief's fields. The page calls this on every edit; the assistant never writes it directly. */
export function saveDraft(next) {
  draft = { ...next };
  try {
    globalThis.localStorage?.setItem(BRIEF_KEY, JSON.stringify(draft));
  } catch {
    // Storage full or blocked: the brief still holds until the page closes.
  }
  globalThis.dispatchEvent?.(new CustomEvent(BRIEF_EVENT));
}

/** What the Desk is, who it works for, what it can and cannot do, its partners and today's date. */
export function getDeskProfile(now = new Date()) {
  return {
    ok: true,
    demo: true,
    notice: DEMO_NOTICE,
    name: "TradeBridge Desk",
    workingFor: { ...BUSINESS },
    corridor: { origin: `${ORIGIN.city}, ${ORIGIN.country}`, destinations: DESTINATIONS.map((d) => `${d.city}, ${d.country}`) },
    capabilities: [...CAPABILITIES],
    cannotDo: [...CANNOT_DO],
    partners: PARTNERS.map((p) => ({ name: p.name, link: p.site, offers: p.offers })),
    timeZone: TIME_ZONE,
    today: dated(todayIso(now)),
  };
}

/** The brief on the page now, checked, with today's date for working out dates given in words. */
export function getTradeBrief(now = new Date()) {
  const fields = currentDraft(now);
  const checked = validateBrief(fields, now);
  return { ok: true, demo: true, today: dated(todayIso(now)), fields: { ...fields }, ready: checked.ok, ...(checked.ok ? checked : { issues: checked.issues }) };
}
