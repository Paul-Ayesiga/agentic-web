// TradeBridge Desk: the Trade Dossier. It brings together the brief and what each partner site's own page computed
// for it, and works out the assumptions, unknowns and risks by fixed rules. No AI writes any of it.
// The page, the get_trade_dossier site action and the Node tests all import this file.
//
// Partner results reach this page from each partner's own ?view=card frame (packages/ui agent/embed-card.ts): the
// partner computes them, by its own rules, from the exact arguments its agent ran with. The Desk checks their shape
// here and never works out a price, a match or a requirement itself.

import { BUSINESS, BUYERS, CURRENCY, DEMO_NOTICE, LOGISTICS, PARTNERS, RATES, RATE_DATE, TIME_ZONE, TRADEREADY, currentDraft, toUsdMinor, todayIso, validateBrief } from "./desk-core.js";

const DOSSIER_KEY = "tradebridge-desk-dossier";
/** The event the page listens to when a partner result or the RFQ review changes. */
export const DOSSIER_EVENT = "tradebridge:dossier";
/**
 * TradeReady's certificate-of-origin line names this limit (from KRA and the EAC rules of origin manual). The Desk
 * uses it only to compare the private value it holds, and only when that line is in TradeReady's result.
 */
const SIMPLIFIED_ORIGIN_LIMIT_MINOR = 200000;
const READINESS_STATUSES = ["user_input_needed", "source_check_needed", "prepared", "not_applicable", "unknown"];

// ---- Checking what a partner frame sent. Anything unexpected is refused, never repaired. ----

const isText = (v, max = 4000) => typeof v === "string" && v.length > 0 && v.length <= max;
const isDate = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isCount = (v) => Number.isInteger(v) && v >= 0;
const isList = (v, max) => Array.isArray(v) && v.length <= max;
const texts = (v, max = 10) => (isList(v, max) && v.every((x) => isText(x, 400)) ? [...v] : null);
const city = (place) => (typeof place === "string" ? place.split(",")[0].trim() : "");

function logisticsView(r) {
  if (r?.ok !== true || r.demo !== true || !isText(r.notice, 200) || !isText(r.tariffVersion, 80) || r.currency !== CURRENCY) return null;
  const q = r.request;
  if (!isText(q?.destination, 80) || !isText(q.commodity, 40) || typeof q.weightKg !== "number" || !isDate(q.shipDate?.date)) return null;
  if (!isList(r.options, 10) || r.options.length === 0) return null;
  const options = [];
  for (const o of r.options) {
    if (!isText(o?.name, 120) || !isText(o.mode, 20) || !isCount(o.totalMinor) || !isCount(o.transitDays?.min) || !isCount(o.transitDays?.max)) return null;
    if (!isDate(o.estimatedArrival?.earliest?.date) || !isDate(o.estimatedArrival?.latest?.date)) return null;
    options.push({ name: o.name, mode: o.mode, via: isText(o.via, 120) ? o.via : null, totalMinor: o.totalMinor, transitDays: { min: o.transitDays.min, max: o.transitDays.max }, arrival: { earliest: o.estimatedArrival.earliest.date, latest: o.estimatedArrival.latest.date } });
  }
  const assumptions = texts(r.assumptions);
  const exclusions = texts(r.exclusions);
  if (!assumptions || !exclusions) return null;
  return { notice: r.notice, version: r.tariffVersion, computedAt: r.estimatedAt, currency: r.currency, assumptions, exclusions, lot: { city: city(q.destination), commodity: q.commodity, kg: q.weightKg, shipDate: q.shipDate.date }, options };
}

function buyersView(r) {
  const s = r?.search;
  if (s?.ok !== true || s.demo !== true || !isText(s.notice, 200) || !isText(s.catalogueVersion, 80) || !isList(s.matches, 20)) return null;
  const caveats = texts(s.caveats);
  if (!caveats) return null;
  if (!isText(s.request?.destination, 80) || !isText(s.request.commodity, 40) || typeof s.request.quantityKg !== "number") return null;
  const matches = [];
  for (const m of s.matches) {
    if (!isText(m?.buyerId, 40) || !isText(m.label, 60) || !isText(m.kind, 80) || !["strong", "partial"].includes(m.fit) || !isList(m.reasons, 10) || !m.reasons.every((x) => isText(x, 200))) return null;
    if (m.recordType !== "demo_fixture" || m.contactability !== "not_contactable") return null;
    matches.push({ buyerId: m.buyerId, label: m.label, kind: m.kind, city: city(m.city) || m.city, basedIn: isText(m.basedIn, 80) ? m.basedIn : null, fit: m.fit, reasons: [...m.reasons] });
  }
  let draft = null;
  const d = r.draft;
  if (d?.ok === true) {
    if (d.status !== "draft_not_sent" || !isText(d.subject, 300) || !isText(d.body, 4000) || !isList(d.placeholders, 10) || !isList(d.reviewNotes, 10)) return null;
    if (!isText(d.buyer?.buyerId, 40) || !isText(d.buyer.label, 60) || !isDate(d.request?.shipDate?.date)) return null;
    draft = { buyerId: d.buyer.buyerId, buyerLabel: d.buyer.label, subject: d.subject, body: d.body, placeholders: d.placeholders.filter((p) => isText(p, 80)), reviewNotes: d.reviewNotes.filter((n) => isText(n, 300)), shipDate: d.request.shipDate.date };
  }
  return { notice: s.notice, version: s.catalogueVersion, computedAt: s.searchedAt, caveats, lot: { city: city(s.request.destination), commodity: s.request.commodity, kg: s.request.quantityKg }, matches, draft };
}

function readinessView(r) {
  if (r?.ok !== true || !isText(r.notice, 200) || !isText(r.catalogueVersion, 80) || !isList(r.items, 40) || !isList(r.disclaimer, 10)) return null;
  const q = r.request;
  if (!isText(q?.destination, 80) || !isText(q.commodity, 40) || typeof q.quantityKg !== "number") return null;
  const items = [];
  for (const i of r.items) {
    if (!isText(i?.id, 60) || !isText(i.title, 200) || !isText(i.stage, 60) || !READINESS_STATUSES.includes(i.status) || !isText(i.who, 200) || !isText(i.applicability, 1200) || !isList(i.sources, 10)) return null;
    const sources = [];
    for (const s of i.sources) {
      if (!isText(s?.agency, 200) || !isText(s.title, 200) || !isText(s.url, 400) || !s.url.startsWith("https://") || !isDate(s.checkedAt)) return null;
      sources.push({ agency: s.agency, title: s.title, url: s.url, checkedAt: s.checkedAt });
    }
    items.push({ id: i.id, stage: i.stage, title: i.title, status: i.status, who: i.who, applicability: i.applicability, nextStep: isText(i.nextStep, 600) ? i.nextStep : null, sources, demo: i.demo === true });
  }
  return { notice: r.notice, version: r.catalogueVersion, computedAt: r.assessedAt, lot: { city: city(q.destination), commodity: q.commodity, kg: q.quantityKg, shipDate: q.shipDate?.date ?? null }, items, disclaimer: r.disclaimer.filter((d) => isText(d, 400)) };
}

const VIEWS = { [LOGISTICS.id]: logisticsView, [BUYERS.id]: buyersView, [TRADEREADY.id]: readinessView };

// ---- What this browser keeps: partner results and the visitor's RFQ review, never sent anywhere. ----

let store = null;

function load() {
  if (store) return store;
  try {
    store = JSON.parse(globalThis.localStorage?.getItem(DOSSIER_KEY) ?? "null");
  } catch {
    store = null;
  }
  if (!store || typeof store !== "object") store = {};
  store.results ??= {};
  store.rfq ??= null;
  return store;
}

function save() {
  try {
    globalThis.localStorage?.setItem(DOSSIER_KEY, JSON.stringify(store));
  } catch {
    // Storage full or blocked: the dossier still holds until the page closes.
  }
  globalThis.dispatchEvent?.(new CustomEvent(DOSSIER_EVENT));
}

/**
 * Keep a result a partner's own card sent, after checking its shape. The page calls this only for a message from
 * that partner's origin and frame.
 *
 * :return: {ok: true} or {ok: false, reason}.
 */
export function acceptPartnerResult(partnerId, result, now = new Date()) {
  const view = VIEWS[partnerId]?.(result);
  if (!view) return { ok: false, reason: `The result from ${partnerId} did not have the expected shape, so it was not kept.` };
  const s = load();
  const before = JSON.stringify({ ...s.results[partnerId], receivedAt: undefined });
  if (before === JSON.stringify({ ...view, receivedAt: undefined })) return { ok: true };
  s.results[partnerId] = { ...view, receivedAt: now.toISOString() };
  save();
  return { ok: true };
}

/** The visitor's edits to the RFQ draft, and whether they marked it reviewed. The draft stays unsent either way. */
export function saveRfqReview({ buyerId, subject, body, reviewed }, now = new Date()) {
  const s = load();
  s.rfq = { buyerId, subject: String(subject).slice(0, 300), body: String(body).slice(0, 4000), reviewedAt: reviewed ? now.toISOString() : null };
  save();
}

/** Forget every partner result and RFQ edit in this browser. */
export function clearDossier() {
  store = { results: {}, rfq: null };
  save();
}

// ---- Composing the dossier. ----

/** Whether a partner's result was computed for this brief: same city, coffee, quantity and, where it has one, date. */
function forBrief(lot, brief) {
  if (!lot) return false;
  const sameDate = !lot.shipDate || lot.shipDate === brief.shipDate.date;
  return lot.city.toLowerCase() === brief.destination.city.toLowerCase() && lot.commodity === brief.commodity && Number(lot.kg) === brief.quantityKg && sameDate;
}

function section(partner, view, brief) {
  if (!view) return { partner: partner.name, site: partner.site, state: "not_asked" };
  if (!forBrief(view.lot, brief)) return { partner: partner.name, site: partner.site, state: "other_brief", lot: view.lot, receivedAt: view.receivedAt };
  return { partner: partner.name, site: partner.site, state: "ready", ...view };
}

const money = (minor, currency = CURRENCY) => {
  const { digits } = RATES[currency];
  return `${currency} ${new Intl.NumberFormat("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(minor / 10 ** digits)}`;
};
const daysUntil = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);

/**
 * The Trade Dossier for the brief on the page now. Every section says where it came from and whether it is ready,
 * not asked, or for another brief. `flags` are the assumptions, unknowns and risks, each worked out by a rule below.
 */
export function composeDossier(now = new Date()) {
  const checked = validateBrief(currentDraft(now), now);
  const base = { ok: true, demo: true, notice: DEMO_NOTICE, generatedAt: now.toISOString(), timeZone: TIME_ZONE, business: { ...BUSINESS } };
  if (!checked.ok) return { ...base, ready: /** @type {const} */ (false), issues: checked.issues, reason: "The brief is not complete, so there is no dossier yet." };
  const { brief } = checked;
  const s = load();
  const logistics = section(LOGISTICS, s.results[LOGISTICS.id], brief);
  const buyers = section(BUYERS, s.results[BUYERS.id], brief);
  const readiness = section(TRADEREADY, s.results[TRADEREADY.id], brief);

  // The RFQ: the partner's draft, with the visitor's own edits when they were made to this same draft.
  let rfq = { state: "not_drafted" };
  const draft = buyers.state === "ready" ? buyers.draft : null;
  if (draft && draft.shipDate === brief.shipDate.date) {
    const edits = s.rfq?.buyerId === draft.buyerId ? s.rfq : null;
    const subject = edits?.subject ?? draft.subject;
    const body = edits?.body ?? draft.body;
    rfq = {
      state: edits?.reviewedAt ? "reviewed" : "draft",
      buyerId: draft.buyerId,
      buyerLabel: draft.buyerLabel,
      subject,
      body,
      edited: !!edits && (edits.subject !== draft.subject || edits.body !== draft.body),
      reviewedAt: edits?.reviewedAt ?? null,
      placeholdersLeft: draft.placeholders.filter((p) => body.includes(p) || subject.includes(p)),
      notes: draft.reviewNotes,
      sent: false,
    };
  }

  const flags = [];
  const flag = (kind, text, from, sources = []) => flags.push({ kind, text, from, sources });
  for (const [sec, what] of [[logistics, "TradeBridge Logistics"], [buyers, "TradeBridge Buyer Exchange"], [readiness, "TradeBridge TradeReady"]]) {
    if (sec.state === "not_asked") flag("missing", `${what} has not been asked about this brief yet.`, "TradeBridge Desk");
    if (sec.state === "other_brief") flag("missing", `${what.endsWith("s") ? `${what}'` : `${what}'s`} last result was for a different brief. Ask it again for this one.`, "TradeBridge Desk");
  }
  // Each partner's own assumptions and caveats, word for word.
  if (logistics.state === "ready") {
    for (const a of logistics.assumptions) flag("assumption", a, LOGISTICS.name);
    flag("assumption", `Not in the delivery prices: ${logistics.exclusions.join("; ")}.`, LOGISTICS.name);
  }
  if (buyers.state === "ready") for (const c of buyers.caveats) flag("assumption", c, BUYERS.name);
  if (rfq.state !== "not_drafted") {
    flag("assumption", "The request for quotation is a draft. Nothing has been sent: neither the Desk nor Buyer Exchange can send it.", "TradeBridge Desk");
    if (rfq.placeholdersLeft.length) flag("risk", `The RFQ still has placeholders to fill in: ${rfq.placeholdersLeft.join(", ")}.`, "TradeBridge Desk");
  }
  if (readiness.state === "ready") {
    for (const item of readiness.items.filter((i) => i.status === "unknown" || i.status === "source_check_needed")) {
      flag("unknown", `${item.title}: ${item.nextStep ?? "Needs verification with the relevant authority."}`, TRADEREADY.name, item.sources);
    }
    const open = readiness.items.filter((i) => i.status === "user_input_needed").length;
    const days = daysUntil(todayIso(now), brief.shipDate.date);
    if (open) flag("risk", `${open} readiness ${open === 1 ? "line needs" : "lines need"} your answer on TradeReady's page, and the lot leaves in ${days} ${days === 1 ? "day" : "days"}.`, TRADEREADY.name);
    const origin = readiness.items.find((i) => i.id === "certificate_of_origin");
    if (origin && brief.declaredValue && /USD 2,000/.test(origin.applicability)) {
      // A value in shillings is compared through its central bank's dated reference rate, and says so.
      const { minor, currency } = brief.declaredValue;
      const usd = toUsdMinor(minor, currency);
      const converted = currency !== CURRENCY;
      const shown = converted ? `${money(minor, currency)} (about ${money(usd)} at ${RATES[currency].source}'s rate of ${RATE_DATE})` : money(minor);
      const over = usd > SIMPLIFIED_ORIGIN_LIMIT_MINOR;
      const near = converted && Math.abs(usd - SIMPLIFIED_ORIGIN_LIMIT_MINOR) <= SIMPLIFIED_ORIGIN_LIMIT_MINOR * 0.05;
      flag(over ? "risk" : "assumption", `The private declared value, ${shown}, is ${over ? "over" : "within"} USD 2,000, so by TradeReady's certificate-of-origin line ${over ? "the simplified certificate does not apply: plan for an EAC Certificate of Origin from URA" : "the simplified certificate at the border may apply"}.${near ? " It is within 5% of the limit, so the rate customs uses on the day may change the answer." : ""} Answer that question on TradeReady's page to see the line for your lot.`, "TradeBridge Desk, from TradeReady's line", origin.sources);
    }
  }

  return {
    ...base,
    ready: /** @type {const} */ (true),
    brief,
    sections: { logistics, buyers, rfq, readiness },
    flags,
    partners: PARTNERS.map((p) => ({ id: p.id, name: p.name, site: p.site })),
  };
}
