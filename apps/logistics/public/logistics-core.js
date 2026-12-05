// TradeBridge Logistics business rules: the one copy used by the React page, the agent's
// site actions (site-actions.js), the action bridge (bridge/bridge-actions.js) and the tests.
// Plain ES module with no DOM access, so the bridge's hidden frame and Node can load it.
//
// EVERY NUMBER HERE IS SYNTHETIC DEMONSTRATION DATA. TradeBridge Logistics is a prototype,
// not a carrier. No rate, transit time or service below is a real offer or real capacity.

export const DEMO_NOTICE = "ILLUSTRATIVE DEMO DATA — NOT A LIVE CARRIER QUOTE";
export const TARIFF_VERSION = "synthetic-demo-2026-12";
export const CURRENCY = "USD";
export const MAX_WEIGHT_KG = 20000;
export const MAX_DAYS_AHEAD = 90;
// Dates follow East Africa Time, where the demo routes run.
export const TIME_ZONE = "Africa/Nairobi";

export const COMMODITIES = [
  { id: "green_coffee", label: "Green coffee beans (bagged)" },
  { id: "roasted_coffee", label: "Roasted coffee (bagged)" },
];

// Amounts are integer minor units (US cents), as the design system's Money expects.
export const HANDLING = [
  { id: "moisture_protection", label: "Moisture protection liners", perKgMinor: 5, flatMinor: 0 },
  { id: "palletised", label: "Palletised loading", perKgMinor: 0, flatMinor: 4000 },
  { id: "temperature_log", label: "Temperature logger", perKgMinor: 0, flatMinor: 6000 },
];

const ROUTES = [
  {
    routeId: "kla-nbo",
    origin: { city: "Kampala", country: "Uganda" },
    destination: { city: "Nairobi", country: "Kenya" },
    services: [
      { serviceId: "road_groupage", name: "Shared truck", summary: "Usually the cheapest. Your bags travel with other traders' cargo.", mode: "road", via: "Malaba border", transitDays: { min: 3, max: 5 }, minWeightKg: 50, maxWeightKg: 5000, baseMinor: 12000, perKgMinor: 38 },
      { serviceId: "road_dedicated", name: "Whole truck (up to 10 tonnes)", summary: "The truck carries only your cargo. One price up to 10 tonnes.", mode: "road", via: "Malaba border", transitDays: { min: 2, max: 3 }, minWeightKg: 500, maxWeightKg: 10000, baseMinor: 145000, perKgMinor: 0 },
      { serviceId: "air_freight", name: "Air freight (Entebbe to Nairobi)", summary: "The fastest, and the most expensive per kilogram.", mode: "air", via: "Entebbe International Airport", transitDays: { min: 1, max: 2 }, minWeightKg: 1, maxWeightKg: 2000, baseMinor: 8500, perKgMinor: 210 },
    ],
  },
  {
    routeId: "kla-mba",
    origin: { city: "Kampala", country: "Uganda" },
    destination: { city: "Mombasa", country: "Kenya" },
    services: [
      { serviceId: "road_groupage", name: "Shared truck", summary: "Usually the cheapest. Your bags travel with other traders' cargo.", mode: "road", via: "Malaba border", transitDays: { min: 5, max: 7 }, minWeightKg: 50, maxWeightKg: 5000, baseMinor: 16000, perKgMinor: 52 },
      { serviceId: "road_dedicated", name: "Whole truck (up to 10 tonnes)", summary: "The truck carries only your cargo. One price up to 10 tonnes.", mode: "road", via: "Malaba border", transitDays: { min: 4, max: 5 }, minWeightKg: 500, maxWeightKg: 10000, baseMinor: 210000, perKgMinor: 0 },
    ],
  },
];

const ASSUMPTIONS = [
  `Synthetic demonstration tariff ${TARIFF_VERSION}. Not a rate from any real carrier.`,
  "Cargo is bagged, dry and ready for loading at the origin city.",
  "Transit times are illustrative calendar days from the requested shipping date and ignore border queues.",
  "Prices are in US dollars, before taxes.",
];

const EXCLUSIONS = [
  "Customs clearance, duties, taxes and clearing agent fees",
  "Export permits, phytosanitary certificates and certificate of origin fees",
  "Cargo insurance",
  "Warehousing, demurrage and waiting time",
  "Any booking, pickup or guarantee of real capacity",
];

const CAPABILITIES = [
  "List the demonstration routes and services",
  "Estimate an illustrative shipping cost and transit time for coffee cargo",
];

const CANNOT_DO = [
  "Book, reserve or hold transport",
  "Take payments or issue invoices",
  "Clear customs or guarantee border or permit outcomes",
  "Confirm real truck, flight or warehouse capacity",
  "Track shipments",
  "Quote routes or commodities outside the demonstration catalogue",
];

const refuse = (reason, field) => ({ ok: false, reason, field });

/** The calendar date in East Africa Time, as YYYY-MM-DD. */
export function todayIso(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function weekday(iso) {
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
}

/** A YYYY-MM-DD calendar date plus a number of days, worked out in UTC so no time zone can shift it. */
export function addDays(iso, days) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function dated(iso) {
  return { date: iso, weekday: weekday(iso) };
}

function place(p) {
  return `${p.city}, ${p.country}`;
}

// "Kampala", "kampala, uganda" and " KAMPALA " all name the same city.
function cityKey(text) {
  return String(text ?? "").split(",")[0].trim().toLowerCase();
}

function routeView(route) {
  return {
    routeId: route.routeId,
    origin: place(route.origin),
    destination: place(route.destination),
    services: route.services.map(({ serviceId, name, summary, mode, via, transitDays, minWeightKg, maxWeightKg }) =>
      ({ serviceId, name, summary, mode, via, transitDays: { ...transitDays }, minWeightKg, maxWeightKg })),
  };
}

export const ROUTE_LABELS = ROUTES.map((r) => `${r.origin.city} → ${r.destination.city}`);
export const ORIGIN_CITIES = [...new Set(ROUTES.map((r) => place(r.origin)))];
export const DESTINATION_CITIES = [...new Set(ROUTES.map((r) => place(r.destination)))];

/** What this prototype is, what it can and cannot do, and today's date. */
export function getLogisticsProfile(now = new Date()) {
  return {
    ok: true,
    demo: true,
    notice: DEMO_NOTICE,
    name: "TradeBridge Logistics",
    kind: "Prototype logistics quotation website using synthetic demonstration data. Not a real carrier.",
    capabilities: [...CAPABILITIES],
    cannotDo: [...CANNOT_DO],
    commodities: COMMODITIES.map((c) => ({ ...c })),
    handlingOptions: HANDLING.map(({ id, label }) => ({ id, label })),
    maxWeightKg: MAX_WEIGHT_KG,
    timeZone: TIME_ZONE,
    today: dated(todayIso(now)),
    latestShipDate: dated(addDays(todayIso(now), MAX_DAYS_AHEAD)),
  };
}

/** Every demonstration route and the services on it. */
export function getRouteCatalog() {
  return {
    ok: true,
    demo: true,
    notice: DEMO_NOTICE,
    tariffVersion: TARIFF_VERSION,
    routes: ROUTES.map(routeView),
  };
}

/**
 * An illustrative estimate for one shipment, from the synthetic tariff.
 *
 * :param input: origin, destination, commodity, weightKg, shipDate (YYYY-MM-DD), handling (ids).
 * :param now: The current time, for the date window and the estimate timestamp.
 * :return: {ok: true, ...estimate} or {ok: false, reason, field}. Never throws on bad input.
 */
export function estimateRouteQuote(input, now = new Date()) {
  const args = input && typeof input === "object" ? input : {};
  const route = ROUTES.find((r) => cityKey(r.origin.city) === cityKey(args.origin)
    && cityKey(r.destination.city) === cityKey(args.destination));
  if (!route) {
    const originKnown = ROUTES.some((r) => cityKey(r.origin.city) === cityKey(args.origin));
    return refuse(`No demonstration route from "${args.origin ?? ""}" to "${args.destination ?? ""}". Demo routes: ${ROUTE_LABELS.join(", ")}.`,
      originKnown ? "destination" : "origin");
  }
  const commodity = COMMODITIES.find((c) => c.id === args.commodity);
  if (!commodity) {
    return refuse(`Commodity must be one of: ${COMMODITIES.map((c) => c.id).join(", ")}.`, "commodity");
  }
  const weightKg = args.weightKg;
  if (typeof weightKg !== "number" || !Number.isFinite(weightKg) || weightKg <= 0) {
    return refuse("Weight must be a number of kilograms greater than 0.", "weightKg");
  }
  if (weightKg > MAX_WEIGHT_KG) {
    return refuse(`Weight must be at most ${MAX_WEIGHT_KG} kg for a demonstration estimate.`, "weightKg");
  }
  const shipDate = args.shipDate;
  // Date rolls 2026-02-30 over to March, and 2026-13-01 is NaN: both fail the round trip.
  const parsed = typeof shipDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(shipDate) ? new Date(`${shipDate}T00:00:00Z`) : null;
  if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== shipDate) {
    return refuse("Shipping date must be a real date in YYYY-MM-DD form.", "shipDate");
  }
  const today = todayIso(now);
  const lastDate = addDays(today, MAX_DAYS_AHEAD);
  if (shipDate < today || shipDate > lastDate) {
    return refuse(`Shipping date must be between ${today} and ${lastDate}.`, "shipDate");
  }
  const handlingIds = args.handling === undefined ? [] : args.handling;
  if (!Array.isArray(handlingIds)) {
    return refuse("Handling must be a list of handling option ids.", "handling");
  }
  const handling = [];
  for (const id of new Set(handlingIds)) {
    const option = HANDLING.find((h) => h.id === id);
    if (!option) {
      return refuse(`Unknown handling option "${id}". Options: ${HANDLING.map((h) => h.id).join(", ")}.`, "handling");
    }
    handling.push(option);
  }

  const options = [];
  const unavailableOptions = [];
  for (const service of route.services) {
    if (weightKg < service.minWeightKg || weightKg > service.maxWeightKg) {
      unavailableOptions.push({ serviceId: service.serviceId, name: service.name,
        reason: `Carries ${service.minWeightKg}–${service.maxWeightKg} kg.` });
      continue;
    }
    const breakdown = [{ label: "Base charge", amountMinor: service.baseMinor }];
    if (service.perKgMinor) {
      breakdown.push({ label: `Freight (${weightKg} kg)`, amountMinor: Math.round(service.perKgMinor * weightKg) });
    }
    for (const h of handling) {
      breakdown.push({ label: h.label, amountMinor: h.flatMinor + Math.round(h.perKgMinor * weightKg) });
    }
    options.push({
      serviceId: service.serviceId,
      name: service.name,
      summary: service.summary,
      mode: service.mode,
      via: service.via,
      transitDays: { ...service.transitDays },
      estimatedArrival: { earliest: dated(addDays(shipDate, service.transitDays.min)), latest: dated(addDays(shipDate, service.transitDays.max)) },
      breakdown,
      totalMinor: breakdown.reduce((sum, line) => sum + line.amountMinor, 0),
    });
  }
  if (!options.length) {
    return refuse(`No demonstration service on ${route.origin.city} → ${route.destination.city} carries ${weightKg} kg.`, "weightKg");
  }
  options.sort((a, b) => a.totalMinor - b.totalMinor);

  return {
    ok: true,
    demo: true,
    notice: DEMO_NOTICE,
    tariffVersion: TARIFF_VERSION,
    estimatedAt: now.toISOString(),
    currency: CURRENCY,
    request: {
      routeId: route.routeId,
      origin: place(route.origin),
      destination: place(route.destination),
      commodity: commodity.id,
      commodityLabel: commodity.label,
      weightKg,
      shipDate: dated(shipDate),
      handling: handling.map((h) => h.id),
    },
    options,
    unavailableOptions,
    assumptions: [...ASSUMPTIONS],
    exclusions: [...EXCLUSIONS],
  };
}
