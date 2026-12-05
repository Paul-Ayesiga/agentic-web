// The Desk's data rules: what a partner may see, every way a brief can be wrong, and dates that never drift.
import assert from "node:assert/strict";
import test from "node:test";

import {
  addDays, BUSINESS, BUYERS, TRADEREADY, currentDraft, exampleBrief, getDeskProfile, getTradeBrief, LOGISTICS, MAX_DAYS_AHEAD, MAX_KG, PARTNERS, saveDraft, todayIso, validateBrief,
} from "../public/desk-core.js";

const NOW = new Date("2026-12-05T09:00:00Z");
const ok = (changes = {}) => validateBrief({ ...exampleBrief(NOW), ...changes }, NOW);

test("the example brief is the plan's demo shipment, and its partner request is short and private", () => {
  const checked = ok();
  assert.equal(checked.ok, true);
  assert.equal(checked.brief.quantityKg, 500);
  assert.equal(checked.brief.destination.city, "Nairobi");
  assert.equal(checked.brief.declaredValue.private, true);
  const request = checked.partnerRequests[LOGISTICS.tool];
  assert.equal(request, "Estimate delivery: 500 kg green coffee, Kampala to Nairobi, leaving 2026-12-12, with moisture protection.");
  assert.ok(request.length < 140);
  assert.equal(checked.partnerRequests[BUYERS.tool], "Find demo buyers: 500 kg green coffee delivered to Nairobi, leaving 2026-12-12. Draft an RFQ for the best match.");
  assert.equal(checked.partnerRequests[TRADEREADY.tool], "Readiness checklist: 500 kg green coffee, Kampala to Nairobi, Kenya, leaving 2026-12-12.");
  assert.deepEqual(Object.keys(checked.partnerRequests), PARTNERS.map((p) => p.tool));
  for (const line of Object.values(checked.partnerRequests)) {
    for (const secret of [BUSINESS.name, "Nile", "2250", "2,250", "USD", "$"]) assert.ok(!line.includes(secret), `A request carries "${secret}".`);
  }
});

test("every partner request stays under 140 characters, at the largest brief", () => {
  const checked = ok({ destination: "mombasa", commodity: "roasted_coffee", quantityKg: MAX_KG, handling: ["moisture_protection", "palletised", "temperature_log"] });
  for (const request of Object.values(checked.partnerRequests)) assert.ok(request.length < 140, `${request.length}: ${request}`);
});

test("an empty brief reports every missing field at once", () => {
  const refused = validateBrief({}, NOW);
  assert.equal(refused.ok, false);
  assert.deepEqual(refused.issues.map((i) => i.field), ["destination", "commodity", "quantityKg", "shipDate"]);
});

test("each wrong field is refused with its own reason", () => {
  const today = todayIso(NOW);
  for (const [changes, field] of [
    [{ destination: "kigali" }, "destination"],
    [{ commodity: "tea" }, "commodity"],
    [{ quantityKg: 0 }, "quantityKg"],
    [{ quantityKg: -5 }, "quantityKg"],
    [{ quantityKg: MAX_KG + 1 }, "quantityKg"],
    [{ quantityKg: "" }, "quantityKg"],
    [{ shipDate: "2026-02-30" }, "shipDate"],
    [{ shipDate: "12/12/2026" }, "shipDate"],
    [{ shipDate: addDays(today, -1) }, "shipDate"],
    [{ shipDate: addDays(today, MAX_DAYS_AHEAD + 1) }, "shipDate"],
    [{ handling: ["gold_plating"] }, "handling"],
    [{ handling: "moisture_protection" }, "handling"],
    [{ declaredValueMinor: -1 }, "declaredValueMinor"],
    [{ declaredValueMinor: 10.5 }, "declaredValueMinor"],
  ]) {
    const refused = ok(changes);
    assert.equal(refused.ok, false, JSON.stringify(changes));
    assert.deepEqual(refused.issues.map((i) => i.field), [field], JSON.stringify(changes));
  }
  assert.equal(ok({ shipDate: today }).ok, true);
  assert.equal(ok({ shipDate: addDays(today, MAX_DAYS_AHEAD) }).ok, true);
  assert.equal(ok({ declaredValueMinor: null }).brief.declaredValue, null);
  assert.equal(ok({ destination: " Mombasa " }).brief.destination.city, "Mombasa");
});

test("bags and kilograms agree", () => {
  assert.equal(ok({ quantityKg: 1200 }).brief.bags, 20);
  assert.equal(ok({ quantityKg: 500 }).brief.bags, 8.3);
});

test("the page and the agent's actions share one brief", () => {
  const before = currentDraft(NOW);
  try {
    saveDraft({ ...exampleBrief(NOW), quantityKg: "" });
    const incomplete = getTradeBrief(NOW);
    assert.equal(incomplete.ready, false);
    assert.equal(incomplete.partnerRequests, undefined);
    assert.deepEqual(incomplete.issues.map((i) => i.field), ["quantityKg"]);
    saveDraft({ ...exampleBrief(NOW), quantityKg: 900 });
    const ready = getTradeBrief(NOW);
    assert.equal(ready.ready, true);
    assert.match(ready.partnerRequests[LOGISTICS.tool], /^Estimate delivery: 900 kg /);
  } finally {
    saveDraft(before);
  }
});

test("dates are East Africa Time calendar days, whatever the clock", () => {
  // 22:30 UTC on 31 Dec is already 1 Jan in Kampala.
  const lateUtc = new Date("2026-12-31T22:30:00Z");
  assert.equal(todayIso(lateUtc), "2027-01-01");
  assert.equal(getDeskProfile(lateUtc).today.date, "2027-01-01");
  assert.equal(getDeskProfile(lateUtc).today.weekday, "Friday");
  assert.equal(addDays("2027-02-27", 2), "2027-03-01");
  assert.equal(exampleBrief(lateUtc).shipDate, "2027-01-08");
});

test("the profile lists every partner, and the estimate link opens the partner's page with the brief filled in", () => {
  assert.deepEqual(getDeskProfile(NOW).partners.map((p) => p.link), PARTNERS.map((p) => p.site));
  const url = new URL(ok({ commodity: "roasted_coffee", quantityKg: 300, handling: ["moisture_protection", "temperature_log"] }).estimateLink);
  assert.equal(url.origin + "/", LOGISTICS.site);
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    destination: "Nairobi", commodity: "roasted_coffee", weightKg: "300", shipDate: "2026-12-12", handling: "moisture_protection,temperature_log",
  });
  const buyers = new URL(ok({ quantityKg: 800, destination: "mombasa" }).buyersLink);
  assert.equal(buyers.origin + "/", BUYERS.site);
  assert.deepEqual(Object.fromEntries(buyers.searchParams), {
    destination: "Mombasa", commodity: "green_coffee", quantityKg: "800", shipDate: "2026-12-12", handling: "moisture_protection",
  });
  // TradeReady's link carries only the shipment: no value, so its value question stays the visitor's to answer there.
  const ready = new URL(ok({ quantityKg: 800, destination: "mombasa" }).tradereadyLink);
  assert.equal(ready.origin + "/", TRADEREADY.site);
  assert.deepEqual(Object.fromEntries(ready.searchParams), { destination: "Mombasa", commodity: "green_coffee", quantityKg: "800", shipDate: "2026-12-12" });
});
