// TradeBridge Buyer Exchange business rules: the one copy used by the React page, the agent's
// site actions (site-actions.js), the action bridge (bridge/bridge-actions.js) and the tests.
// Plain ES module with no DOM access, so the bridge's hidden frame and Node can load it.
//
// EVERY BUYER HERE IS FICTIONAL SAMPLE DATA. No record below is a real business, none has seen
// or asked for any coffee, and none can be contacted. A request for quotation is only drafted.

export const DEMO_NOTICE = "DEMO DATA — NOT REAL BUYERS";
export const CATALOGUE_VERSION = "demo-buyers-2026-12-v2";
export const MAX_KG = 20000;
export const MAX_DAYS_AHEAD = 90;
// Dates follow East Africa Time, where the demo markets are.
export const TIME_ZONE = "Africa/Nairobi";
/** Ugandan coffee is traded in 60 kg bags. */
export const BAG_KG = 60;

export const COMMODITIES = [
  { id: "green_coffee", label: "Green coffee beans", short: "green coffee" },
  { id: "roasted_coffee", label: "Roasted coffee", short: "roasted coffee" },
];

export const MARKETS = [
  { id: "nairobi", city: "Nairobi", country: "Kenya" },
  { id: "mombasa", city: "Mombasa", country: "Kenya" },
];

// The same ids TradeBridge Desk and TradeBridge Logistics use.
export const HANDLING = [
  { id: "moisture_protection", label: "moisture protection liners" },
  { id: "palletised", label: "palletised loading" },
  { id: "temperature_log", label: "a temperature log" },
];

// Where every record comes from, shown with each match: the plan's BuyerMatch provenance fields.
const PROVENANCE = {
  recordType: "demo_fixture",
  source: "TradeBridge Buyer Exchange sample catalogue (fictional)",
  checkedAt: "2026-12-01",
  contactability: "not_contactable",
};

// Names are invented for the demo (checked against a web search on 2026-12-05: no business found by these names).
// Buyers abroad take the coffee in Nairobi or Mombasa and ship it on themselves; basedIn says where they are.
const BUYERS = [
  { buyerId: "demo-buyer-a", label: "Mvuli Roasting House", kind: "Specialty roastery", market: "nairobi", commodities: ["green_coffee"], lotKg: { min: 300, max: 2000 }, profile: "A sample roastery that roasts small single-origin lots." },
  { buyerId: "demo-buyer-b", label: "Asubuhi Café Group", kind: "Café group", market: "nairobi", commodities: ["roasted_coffee"], lotKg: { min: 100, max: 800 }, profile: "A sample café group that buys roasted beans for its own cafés." },
  { buyerId: "demo-buyer-c", label: "Rift Line Coffee Traders", kind: "Green coffee trader", market: "nairobi", commodities: ["green_coffee"], lotKg: { min: 2000, max: 15000 }, profile: "A sample trading house that buys large green lots to resell." },
  { buyerId: "demo-buyer-d", label: "Kilele Hotels Group", kind: "Hotel group", market: "nairobi", commodities: ["roasted_coffee"], lotKg: { min: 50, max: 400 }, profile: "A sample hotel group that buys roasted beans for its restaurants." },
  { buyerId: "demo-buyer-e", label: "Pwani Blend and Export House", kind: "Blending and export house", market: "mombasa", commodities: ["green_coffee"], lotKg: { min: 5000, max: 20000 }, profile: "A sample blender that buys container-sized green lots near the port." },
  { buyerId: "demo-buyer-f", label: "Mnazi Roastery", kind: "Roastery", market: "mombasa", commodities: ["green_coffee"], lotKg: { min: 500, max: 3000 }, profile: "A sample coastal roastery that buys mid-sized green lots." },
  { buyerId: "demo-buyer-g", label: "Upepo Coffee Packers", kind: "Retail packer", market: "mombasa", commodities: ["roasted_coffee"], lotKg: { min: 500, max: 5000 }, profile: "A sample packer that sells roasted coffee under shop brands." },
  { buyerId: "demo-buyer-h", label: "Mlango Ship and Hotel Supplies", kind: "Catering supplier", market: "mombasa", commodities: ["roasted_coffee", "green_coffee"], lotKg: { min: 100, max: 1000 }, profile: "A sample supplier to hotels and ships, buying green and roasted coffee." },
  { buyerId: "demo-buyer-i", label: "Nordkai Kaffee Import", kind: "Green coffee importer", market: "mombasa", basedIn: { city: "Hamburg", country: "Germany" }, commodities: ["green_coffee"], lotKg: { min: 5000, max: 19200 }, profile: "A sample importer that takes container lots at Mombasa port and ships them to Hamburg for German roasters." },
  { buyerId: "demo-buyer-j", label: "Torrefazione Bora Chiara", kind: "Espresso roastery", market: "mombasa", basedIn: { city: "Trieste", country: "Italy" }, commodities: ["green_coffee"], lotKg: { min: 2000, max: 10000 }, profile: "A sample espresso roaster that ships green lots from Mombasa to Trieste for its blends." },
  { buyerId: "demo-buyer-k", label: "Kiritsu Coffee Trading", kind: "Trading house", market: "nairobi", basedIn: { city: "Yokohama", country: "Japan" }, commodities: ["green_coffee"], lotKg: { min: 1000, max: 6000 }, profile: "A sample trading house that buys through a Nairobi office and ships to roasters in Japan." },
  { buyerId: "demo-buyer-l", label: "Dhow Harbour Roasters", kind: "Roastery and café supplier", market: "mombasa", basedIn: { city: "Dubai", country: "United Arab Emirates" }, commodities: ["green_coffee", "roasted_coffee"], lotKg: { min: 300, max: 3000 }, profile: "A sample Dubai roaster that ships green and roasted coffee from Mombasa for its cafés." },
  { buyerId: "demo-buyer-m", label: "Redwood Pier Green Coffee", kind: "Specialty green importer", market: "mombasa", basedIn: { city: "Oakland", country: "United States" }, commodities: ["green_coffee"], lotKg: { min: 600, max: 5000 }, profile: "A sample importer that ships specialty green lots from Mombasa to roasters across the United States." },
  { buyerId: "demo-buyer-n", label: "Sainte-Lune Roasting Co.", kind: "Small roastery", market: "nairobi", basedIn: { city: "Montréal", country: "Canada" }, commodities: ["green_coffee"], lotKg: { min: 300, max: 1500 }, profile: "A sample small roaster that buys single-origin lots through a Nairobi agent and ships them to Montréal." },
];

const METHOD = "Rule-based match on the sample catalogue, with no AI ranking: a buyer must receive in the destination city and buy this kind of coffee. A lot inside the buyer's usual range is a strong fit; outside it, a partial fit.";

const CAVEATS = [
  "Every buyer here is fictional sample data, not a real business.",
  "A match is not interest: no buyer has seen or asked for this coffee.",
  "These buyers cannot be contacted, and this site sends nothing.",
  "A buyer abroad takes the coffee in Kenya and ships it on. The papers for that (transit through Kenya, and the buyer's own country's rules) are not covered by TradeBridge TradeReady's list.",
];

const CAPABILITIES = [
  "List fictional sample buyers, in Kenya and abroad, who take coffee in Nairobi or Mombasa and match a coffee lot, with why each matched",
  "Draft a request for quotation (RFQ) to one of them, for you to review; it is never sent",
];

const CANNOT_DO = [
  "Name or contact real buyers, or share contact details",
  "Send an RFQ or any message, or negotiate",
  "Say whether a buyer wants this coffee or at what price",
  "Arrange transport, payments, contracts or customs",
];

const refuse = (reason, field) => ({ ok: false, reason, field });
const list = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
const kgText = (kg) => new Intl.NumberFormat("en-GB").format(kg);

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

function longDate(iso) {
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
}

// "Nairobi", "nairobi, kenya" and " NAIROBI " all name the same market.
function findMarket(text) {
  const key = String(text ?? "").split(",")[0].trim().toLowerCase();
  return MARKETS.find((m) => m.id === key || m.city.toLowerCase() === key);
}

const place = (market) => `${market.city}, ${market.country}`;

// 2026-02-30 rolls over to March and 2026-13-01 is NaN: both fail the round trip.
function realDate(iso) {
  const date = typeof iso === "string" && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00Z`) : null;
  return !!date && !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === iso;
}

/** The fields both actions share, checked. Returns {market, commodity, quantityKg} or a refusal. */
function checkLot(args) {
  const market = findMarket(args.destination);
  if (!market) return refuse(`No sample buyers in "${args.destination ?? ""}". Demo markets: ${list(MARKETS.map(place))}.`, "destination");
  const commodity = COMMODITIES.find((c) => c.id === args.commodity);
  if (!commodity) return refuse(`Commodity must be one of: ${COMMODITIES.map((c) => c.id).join(", ")}.`, "commodity");
  const kg = args.quantityKg;
  if (typeof kg !== "number" || !Number.isFinite(kg) || kg <= 0) return refuse("Quantity must be a number of kilograms greater than 0.", "quantityKg");
  if (kg > MAX_KG) return refuse(`Quantity must be at most ${kgText(MAX_KG)} kg for this demo.`, "quantityKg");
  return { market, commodity, quantityKg: Math.round(kg * 10) / 10 };
}

function buyerView(buyer) {
  const market = MARKETS.find((m) => m.id === buyer.market);
  return {
    buyerId: buyer.buyerId,
    label: buyer.label,
    kind: buyer.kind,
    city: market.city,
    country: market.country,
    basedIn: place(buyer.basedIn ?? market),
    profile: buyer.profile,
    buys: buyer.commodities.map((id) => COMMODITIES.find((c) => c.id === id).short),
    usualLotKg: { ...buyer.lotKg },
    ...PROVENANCE,
  };
}

/** How one buyer fits a lot: fit and reasons, or why it does not match. */
function fitOf(buyer, { market, commodity, quantityKg }) {
  if (buyer.market !== market.id) return null;
  if (!buyer.commodities.includes(commodity.id)) {
    return { matched: false, reason: `Buys ${list(buyer.commodities.map((id) => COMMODITIES.find((c) => c.id === id).short))} only.` };
  }
  const { min, max } = buyer.lotKg;
  const range = `Usual lots ${kgText(min)}–${kgText(max)} kg`;
  const reasons = [`Buys ${commodity.short}`, buyer.basedIn ? `Takes it in ${market.city}, then ships it on to ${buyer.basedIn.country.startsWith("United ") ? "the " : ""}${buyer.basedIn.country}` : `Receives in ${market.city}`];
  let fit = "strong";
  let distance = 0;
  if (quantityKg < min) {
    fit = "partial";
    distance = (min - quantityKg) / min;
    reasons.push(`${range}: ${kgText(quantityKg)} kg is smaller`);
  } else if (quantityKg > max) {
    fit = "partial";
    distance = (quantityKg - max) / max;
    reasons.push(`${range}: ${kgText(quantityKg)} kg is more, so it could take part of it`);
  } else {
    reasons.push(`${range}: ${kgText(quantityKg)} kg fits`);
  }
  return { matched: true, fit, distance, reasons };
}

/** What this prototype is, what it can and cannot do, and today's date. */
export function getBuyerExchangeProfile(now = new Date()) {
  return {
    ok: true,
    demo: true,
    notice: DEMO_NOTICE,
    name: "TradeBridge Buyer Exchange",
    kind: "Prototype buyer directory with fictional sample buyers. Not a marketplace: it contacts no one.",
    capabilities: [...CAPABILITIES],
    cannotDo: [...CANNOT_DO],
    markets: MARKETS.map(place),
    commodities: COMMODITIES.map(({ id, label }) => ({ id, label })),
    handlingOptions: HANDLING.map(({ id, label }) => ({ id, label })),
    catalogueVersion: CATALOGUE_VERSION,
    buyersInCatalogue: BUYERS.length,
    maxKg: MAX_KG,
    timeZone: TIME_ZONE,
    today: dated(todayIso(now)),
    latestShipDate: dated(addDays(todayIso(now), MAX_DAYS_AHEAD)),
  };
}

/**
 * The sample buyers that match one coffee lot, strongest first, each with why it matched.
 *
 * :param input: destination (city), commodity (id), quantityKg.
 * :param now: The current time, for the search timestamp.
 * :return: {ok: true, request, method, matches, notMatched, caveats} or {ok: false, reason, field}. Never throws.
 */
export function searchBuyers(input, now = new Date()) {
  const args = input && typeof input === "object" ? input : {};
  const lot = checkLot(args);
  if (lot.ok === false) return lot;
  const matches = [];
  const notMatched = [];
  for (const buyer of BUYERS) {
    const fit = fitOf(buyer, lot);
    if (!fit) continue;
    if (!fit.matched) notMatched.push({ buyerId: buyer.buyerId, label: buyer.label, reason: fit.reason });
    else matches.push({ ...buyerView(buyer), fit: fit.fit, reasons: fit.reasons, distance: fit.distance });
  }
  matches.sort((a, b) => (a.fit === b.fit ? a.distance - b.distance : a.fit === "strong" ? -1 : 1));
  return {
    ok: true,
    demo: true,
    notice: DEMO_NOTICE,
    catalogueVersion: CATALOGUE_VERSION,
    searchedAt: now.toISOString(),
    request: { destination: place(lot.market), commodity: lot.commodity.id, commodityLabel: lot.commodity.label, quantityKg: lot.quantityKg },
    method: METHOD,
    matches: matches.map(({ distance: _distance, ...match }) => match),
    notMatched,
    caveats: [...CAVEATS],
  };
}

/**
 * A request for quotation to one sample buyer, as a draft for the visitor to review. It is never sent: this site
 * has no way to send anything. The sender's name and contact details stay placeholders.
 *
 * :param input: buyerId, destination, commodity, quantityKg, shipDate (YYYY-MM-DD), handling (ids, optional).
 * :param now: The current time, for the date window and the draft timestamp.
 * :return: {ok: true, status: "draft_not_sent", buyer, subject, body, ...} or {ok: false, reason, field}.
 */
export function draftRfq(input, now = new Date()) {
  const args = input && typeof input === "object" ? input : {};
  const buyer = BUYERS.find((b) => b.buyerId === args.buyerId);
  if (!buyer) return refuse(`Unknown buyer "${args.buyerId ?? ""}". Use a buyerId from search_buyers.`, "buyerId");
  const lot = checkLot(args);
  if (lot.ok === false) return lot;
  const fit = fitOf(buyer, lot);
  if (!fit?.matched) {
    return refuse(`${buyer.label} does not match this lot in the sample catalogue: ${fit ? fit.reason : `it receives in ${MARKETS.find((m) => m.id === buyer.market).city} only.`}`, "buyerId");
  }
  const today = todayIso(now);
  const lastDay = addDays(today, MAX_DAYS_AHEAD);
  if (!realDate(args.shipDate)) return refuse("The ship date must be a real date in YYYY-MM-DD form.", "shipDate");
  if (args.shipDate < today || args.shipDate > lastDay) return refuse(`The ship date must be between ${today} and ${lastDay}.`, "shipDate");
  const handlingIds = args.handling === undefined ? [] : args.handling;
  if (!Array.isArray(handlingIds)) return refuse("Handling must be a list of handling option ids.", "handling");
  const handling = [];
  for (const id of new Set(handlingIds)) {
    const option = HANDLING.find((h) => h.id === id);
    if (!option) return refuse(`Unknown handling option "${id}". Options: ${HANDLING.map((h) => h.id).join(", ")}.`, "handling");
    handling.push(option);
  }

  const { market, commodity, quantityKg } = lot;
  const bags = Math.round((quantityKg / BAG_KG) * 10) / 10;
  const facts = [
    ["Product", `${commodity.label}, in ${BAG_KG} kg bags`],
    ["Quantity", `${kgText(quantityKg)} kg (about ${kgText(bags)} bags)`],
    ["From", "Kampala, Uganda"],
    ["Delivered to", place(market)],
    ["Ready to leave", longDate(args.shipDate)],
    ...(handling.length ? [["Handling", list(handling.map((h) => h.label))]] : []),
  ];
  const subject = `Request for quotation: ${kgText(quantityKg)} kg ${commodity.short} for delivery to ${market.city}`;
  const body = [
    `To: ${buyer.label} (${buyer.kind.toLowerCase()}, ${place(buyer.basedIn ?? market)})`,
    "From: [Your business name]",
    "",
    `We can supply the following lot and would like your quotation for it:`,
    ...facts.map(([label, value]) => `- ${label}: ${value}`),
    "",
    "Please tell us whether you would consider this lot, the price per kilogram you would offer, and the delivery and payment terms you prefer.",
    "",
    "[Your name]",
    "[Your contact details]",
  ].join("\n");

  return {
    ok: true,
    demo: true,
    notice: DEMO_NOTICE,
    status: "draft_not_sent",
    preparedAt: now.toISOString(),
    buyer: { ...buyerView(buyer), fit: fit.fit, reasons: fit.reasons },
    request: { destination: place(market), commodity: commodity.id, quantityKg, shipDate: dated(args.shipDate), handling: handling.map((h) => h.id) },
    subject,
    body,
    placeholders: ["[Your business name]", "[Your name]", "[Your contact details]"],
    reviewNotes: [
      "Draft only: this site has not sent it, and cannot.",
      `${buyer.label} is fictional sample data, not a real business, and cannot receive it.`,
      "Fill in the placeholders and check every line before using it with a real buyer.",
    ],
  };
}
