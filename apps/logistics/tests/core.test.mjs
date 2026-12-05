// The business rules in public/logistics-core.js: valid estimates, invalid input, unsupported routes.
// Run: node --test "tests/*.test.mjs"  (from apps/logistics)
import assert from "node:assert/strict";
import test from "node:test";

import { DEMO_NOTICE, estimateRouteQuote, getLogisticsProfile, getRouteCatalog, todayIso } from "../public/logistics-core.js";

// 12:00 in Kampala on Saturday 5 December 2026.
const NOW = new Date("2026-12-05T09:00:00Z");
const VALID = { origin: "Kampala", destination: "Nairobi", commodity: "green_coffee", weightKg: 500, shipDate: "2026-12-07" };

const quote = (changes) => estimateRouteQuote({ ...VALID, ...changes }, NOW);

test("500 kg Kampala → Nairobi: every service, lowest first, totals worked out by hand", () => {
  const result = quote({});
  assert.equal(result.ok, true);
  assert.equal(result.demo, true);
  assert.equal(result.notice, DEMO_NOTICE);
  assert.equal(result.estimatedAt, NOW.toISOString());
  assert.equal(result.currency, "USD");
  // Groupage 120.00 + 0.38 × 500 = 310.00; air 85.00 + 2.10 × 500 = 1135.00; dedicated 1450.00 flat.
  assert.deepEqual(result.options.map((o) => [o.serviceId, o.totalMinor]),
    [["road_groupage", 31000], ["air_freight", 113500], ["road_dedicated", 145000]]);
  assert.deepEqual(result.options[0].estimatedArrival, {
    earliest: { date: "2026-12-10", weekday: "Thursday" },
    latest: { date: "2026-12-12", weekday: "Saturday" },
  });
  assert.deepEqual(result.request.shipDate, { date: "2026-12-07", weekday: "Monday" });
  assert.equal(result.request.destination, "Nairobi, Kenya");
  assert.deepEqual(result.unavailableOptions, []);
  assert.ok(result.assumptions.length > 0 && result.exclusions.length > 0);
  for (const option of result.options) {
    assert.equal(option.totalMinor, option.breakdown.reduce((sum, line) => sum + line.amountMinor, 0));
  }
});

test("handling surcharges are added to every option and listed in its breakdown", () => {
  const result = quote({ handling: ["moisture_protection", "palletised", "moisture_protection"] });
  assert.equal(result.ok, true);
  assert.deepEqual(result.request.handling, ["moisture_protection", "palletised"]);
  // + 0.05 × 500 = 25.00 moisture, + 40.00 palletised.
  assert.equal(result.options.find((o) => o.serviceId === "road_groupage").totalMinor, 31000 + 2500 + 4000);
});

test("city names match case-insensitively, with or without the country", () => {
  assert.equal(quote({ origin: "  KAMPALA, Uganda ", destination: "nairobi" }).ok, true);
  assert.equal(quote({ destination: "Mombasa, Kenya" }).request.routeId, "kla-mba");
});

test("services outside their weight limits are listed as unavailable", () => {
  const result = quote({ weightKg: 3000 });
  assert.equal(result.ok, true);
  assert.deepEqual(result.options.map((o) => o.serviceId), ["road_groupage", "road_dedicated"]);
  assert.deepEqual(result.unavailableOptions.map((o) => o.serviceId), ["air_freight"]);
});

test("unsupported routes are refused with the field to fix", () => {
  assert.deepEqual(
    [quote({ destination: "Kigali" }).ok, quote({ destination: "Kigali" }).field],
    [false, "destination"]);
  const unknownOrigin = quote({ origin: "Gulu" });
  assert.equal(unknownOrigin.ok, false);
  assert.equal(unknownOrigin.field, "origin");
  assert.match(unknownOrigin.reason, /Kampala → Nairobi/);
  // Mombasa → Kampala is not a demo route, though both cities appear in the catalogue.
  assert.equal(quote({ origin: "Mombasa", destination: "Kampala" }).ok, false);
});

test("invalid weights are refused", () => {
  for (const weightKg of [0, -5, Number.NaN, Number.POSITIVE_INFINITY, "500", null, undefined, 20001]) {
    const result = quote({ weightKg });
    assert.equal(result.ok, false, `weight ${String(weightKg)} was accepted`);
    assert.equal(result.field, "weightKg");
  }
  // 15,000 kg is under the limit, but no demo service carries it.
  const tooHeavy = quote({ weightKg: 15000 });
  assert.equal(tooHeavy.ok, false);
  assert.equal(tooHeavy.field, "weightKg");
});

test("invalid dates, commodities and handling are refused", () => {
  for (const shipDate of ["2026-12-04", "2027-03-06", "2026-02-30", "2026-13-01", "7 Dec 2026", "", 20261207]) {
    const result = quote({ shipDate });
    assert.equal(result.ok, false, `date ${shipDate} was accepted`);
    assert.equal(result.field, "shipDate");
  }
  assert.equal(quote({ shipDate: "2027-03-05" }).ok, true, "90 days ahead is allowed");
  assert.equal(quote({ commodity: "tea" }).field, "commodity");
  assert.equal(quote({ handling: ["refrigeration"] }).field, "handling");
  assert.equal(quote({ handling: "palletised" }).field, "handling");
});

test("today follows East Africa Time, not UTC", () => {
  // 22:30 UTC on 4 December is already 01:30 on 5 December in Kampala.
  const lateUtc = new Date("2026-12-04T22:30:00Z");
  assert.equal(todayIso(lateUtc), "2026-12-05");
  assert.equal(estimateRouteQuote({ ...VALID, shipDate: "2026-12-04" }, lateUtc).ok, false);
  assert.equal(estimateRouteQuote({ ...VALID, shipDate: "2026-12-05" }, lateUtc).ok, true);
});

test("never throws on missing or malformed input", () => {
  for (const input of [undefined, null, 42, "x", []]) {
    assert.equal(estimateRouteQuote(input, NOW).ok, false);
  }
});

test("profile and catalogue are labelled demo data and say what the site cannot do", () => {
  const profile = getLogisticsProfile(NOW);
  assert.equal(profile.demo, true);
  assert.deepEqual(profile.today, { date: "2026-12-05", weekday: "Saturday" });
  assert.ok(profile.cannotDo.some((line) => /book/i.test(line)));
  assert.ok(profile.cannotDo.some((line) => /customs/i.test(line)));
  const catalog = getRouteCatalog();
  assert.equal(catalog.demo, true);
  assert.deepEqual(catalog.routes.map((r) => r.routeId), ["kla-nbo", "kla-mba"]);
  // Callers get copies: changing a result does not change the catalogue.
  catalog.routes[0].services[0].transitDays.min = 99;
  assert.equal(getRouteCatalog().routes[0].services[0].transitDays.min, 3);
});
