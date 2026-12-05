// Business rules and data for the Nile Bean Co-op seller site. Nile Bean Co-op, its buyers and its orders are
// fictional: synthetic demonstration data for the TradeBridge prototype, not real trade.
// The page (src/lib/core.ts), the site actions and the Node tests all import this file by the same URL.

export const DEMO_NOTICE = "FICTIONAL DEMO BUSINESS — SAMPLE ORDERS, NOT REAL TRADE";
export const CURRENCY = "USD";
/** Ugandan coffee is traded in 60 kg bags. */
export const BAG_KG = 60;
// Dates follow East Africa Time, where the co-op and the demo routes are.
export const TIME_ZONE = "Africa/Nairobi";

/** The partner site that estimates delivery. Its page takes a shipment in its link (see estimateLink). */
// The hosted partner. The same URL is in tradebridge_sme.hocon (tools, link_labels) and agent-manifest.json (allowed_peers).
export const LOGISTICS = {
  name: "TradeBridge Logistics",
  site: "https://tradebridge-logistics.tradebridge-logistics.workers.dev/",
};

const COMMODITIES = {
  green_coffee: { label: "Green coffee beans", short: "green coffee" },
  roasted_coffee: { label: "Roasted coffee", short: "roasted coffee" },
};

const HANDLING = {
  moisture_protection: "moisture protection",
  palletised: "palletised loading",
  temperature_log: "a temperature log",
};

const CAPABILITIES = [
  "Show the co-op's orders from buyers, with what each one needs and when it must leave",
  "Ask TradeBridge Logistics, a partner site, for illustrative delivery prices for an order, after you agree",
  "Link to the partner's full estimate for an order",
];

const CANNOT_DO = [
  "Accept, change or cancel orders",
  "Contact buyers or send invoices",
  "Take or make payments",
  "Book transport or clear customs (TradeBridge Logistics only gives illustrative estimates)",
];

// Order dates are days from today, so the demo always has orders in the partner's booking window.
const ORDERS = [
  { id: "NB-1042", buyer: "Savanna Roasters", city: "Nairobi", country: "Kenya", commodity: "green_coffee", bags: 20, leavesInDays: 3, handling: ["moisture_protection"], pricePerKgMinor: 450 },
  { id: "NB-1043", buyer: "Coastline Coffee Traders", city: "Mombasa", country: "Kenya", commodity: "green_coffee", bags: 60, leavesInDays: 6, handling: ["palletised"], pricePerKgMinor: 430 },
  { id: "NB-1044", buyer: "Kilele Cafés", city: "Nairobi", country: "Kenya", commodity: "roasted_coffee", bags: 5, leavesInDays: 2, handling: ["moisture_protection", "temperature_log"], pricePerKgMinor: 1150 },
  { id: "NB-1045", buyer: "Harbour Bean Exporters", city: "Mombasa", country: "Kenya", commodity: "green_coffee", bags: 150, leavesInDays: 10, handling: [], pricePerKgMinor: 410 },
];

const refuse = (reason, field) => ({ ok: false, reason, field });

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

/** The partner page's link with this shipment filled in, so the visitor sees the full estimate there. */
export function estimateLink({ city, commodity, weightKg, shipDate, handling }) {
  const q = new URLSearchParams({ destination: city, commodity, weightKg: String(weightKg), shipDate });
  if (handling.length) q.set("handling", handling.join(","));
  return `${LOGISTICS.site}?${q}`;
}

function detail(order, now) {
  const weightKg = order.bags * BAG_KG;
  const shipDate = addDays(todayIso(now), order.leavesInDays);
  const commodity = COMMODITIES[order.commodity];
  const handling = order.handling.map((id) => ({ id, label: HANDLING[id] }));
  // The partner sees only this: no buyer, no price, no order number (linking.md: keep it under 140 characters).
  const extras = handling.length ? `, with ${list(handling.map((h) => h.label))}` : "";
  const partnerRequest = `Estimate delivery: ${order.bags} bags (${weightKg} kg) ${commodity.short}, Kampala to ${order.city}, leaving ${shipDate}${extras}.`;
  return {
    id: order.id,
    buyer: `${order.buyer} (fictional)`,
    destination: { city: order.city, country: order.country },
    commodity: order.commodity,
    commodityLabel: commodity.label,
    bags: order.bags,
    weightKg,
    shipDate: dated(shipDate),
    handling,
    currency: CURRENCY,
    pricePerKgMinor: order.pricePerKgMinor,
    valueMinor: weightKg * order.pricePerKgMinor,
    status: "Needs a delivery price",
    partnerRequest,
    estimateLink: estimateLink({ city: order.city, commodity: order.commodity, weightKg, shipDate, handling: order.handling }),
  };
}

/** What this site is, what it can and cannot do, its partner and today's date. */
export function getBusinessProfile(now = new Date()) {
  return {
    ok: true,
    demo: true,
    notice: DEMO_NOTICE,
    name: "Nile Bean Co-op",
    kind: "Fictional coffee co-operative in Kampala, Uganda, used to demonstrate TradeBridge. Not a real business.",
    location: "Kampala, Uganda",
    capabilities: [...CAPABILITIES],
    cannotDo: [...CANNOT_DO],
    partner: { name: LOGISTICS.name, link: LOGISTICS.site, offers: "Illustrative delivery estimates from Kampala to Nairobi and Mombasa, from synthetic demo tariffs" },
    timeZone: TIME_ZONE,
    today: dated(todayIso(now)),
  };
}

/** Every order, newest first, with what it needs. */
export function listOrders(now = new Date()) {
  return { ok: true, demo: true, currency: CURRENCY, orders: ORDERS.map((o) => detail(o, now)) };
}

/** One order by its number, such as NB-1042. */
export function getOrder(input, now = new Date()) {
  const id = typeof input?.orderId === "string" ? input.orderId.trim().toUpperCase() : "";
  const order = ORDERS.find((o) => o.id === id);
  if (!order) return refuse(`No order "${input?.orderId ?? ""}". Orders: ${ORDERS.map((o) => o.id).join(", ")}.`, "orderId");
  return { ok: true, demo: true, order: detail(order, now) };
}

export const ORDER_IDS = ORDERS.map((o) => o.id);
