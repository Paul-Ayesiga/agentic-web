// The Buyer Exchange's rules: honest matches with reasons, every refusal, and drafts that are never sent.
import assert from "node:assert/strict";
import test from "node:test";

import { addDays, draftRfq, getBuyerExchangeProfile, MAX_DAYS_AHEAD, MAX_KG, searchBuyers, todayIso } from "../public/buyer-core.js";

const NOW = new Date("2026-12-05T09:00:00Z");
const TODAY = todayIso(NOW);
const lot = (changes = {}) => ({ destination: "Nairobi", commodity: "green_coffee", quantityKg: 500, ...changes });
const draft = (changes = {}) => draftRfq({ ...lot(), buyerId: "demo-buyer-a", shipDate: addDays(TODAY, 7), handling: ["moisture_protection"], ...changes }, NOW);

test("the plan's demo lot matches a strong fit first, then a partial one, with reasons and the method", () => {
  const found = searchBuyers(lot(), NOW);
  assert.equal(found.ok, true);
  assert.equal(found.demo, true);
  assert.equal(found.notice, "DEMO DATA — NOT REAL BUYERS");
  assert.deepEqual(found.matches.map((m) => [m.buyerId, m.fit]), [["demo-buyer-a", "strong"], ["demo-buyer-n", "strong"], ["demo-buyer-k", "partial"], ["demo-buyer-c", "partial"]]);
  assert.deepEqual(found.matches[0].reasons, ["Buys green coffee", "Receives in Nairobi", "Usual lots 300–2,000 kg: 500 kg fits"]);
  assert.match(found.matches[2].reasons.at(-1), /500 kg is smaller/);
  // Nairobi buyers of roasted coffee only are listed as not matching, with why; Mombasa buyers are not listed.
  assert.deepEqual(found.notMatched.map((n) => n.buyerId), ["demo-buyer-b", "demo-buyer-d"]);
  assert.match(found.method, /no AI ranking/);
  assert.equal(found.request.destination, "Nairobi, Kenya");
});

test("buyers abroad take the coffee in Kenya and say where they ship it on to", () => {
  const found = searchBuyers(lot({ destination: "Mombasa", quantityKg: 6000 }), NOW);
  const hamburg = found.matches.find((m) => m.buyerId === "demo-buyer-i");
  assert.equal(hamburg.basedIn, "Hamburg, Germany");
  assert.equal(hamburg.city, "Mombasa");
  assert.equal(hamburg.reasons[1], "Takes it in Mombasa, then ships it on to Germany");
  assert.ok(found.caveats.some((c) => /transit through Kenya/.test(c)));
  const countries = new Set(["Nairobi", "Mombasa"].flatMap((d) => ["green_coffee", "roasted_coffee"].flatMap((c) => searchBuyers(lot({ destination: d, commodity: c, quantityKg: 1000 }), NOW).matches.map((m) => m.basedIn.split(", ")[1]))));
  for (const country of ["Kenya", "Germany", "Italy", "Japan", "United Arab Emirates", "United States", "Canada"]) assert.ok(countries.has(country), country);
});

test("every buyer record is a fictional, non-contactable fixture with no contact fields", () => {
  for (const market of ["Nairobi", "Mombasa"]) {
    for (const commodity of ["green_coffee", "roasted_coffee"]) {
      for (const m of searchBuyers(lot({ destination: market, commodity }), NOW).matches) {
        assert.equal(m.recordType, "demo_fixture");
        assert.equal(m.contactability, "not_contactable");
        assert.ok(m.label.length > 0 && !/demo buyer/i.test(m.label));
        assert.match(m.basedIn, /^[^,]+, [^,]+$/);
        assert.match(m.profile, /sample/);
        for (const key of Object.keys(m)) assert.ok(!/email|phone|address|website|contact(?!ability)/i.test(key), `${m.buyerId} has ${key}.`);
      }
    }
  }
});

test("a lot bigger than every usual range is still matched as partial, and the city is read loosely", () => {
  const found = searchBuyers(lot({ destination: " mombasa, kenya ", quantityKg: MAX_KG }), NOW);
  assert.ok(found.matches.length > 0);
  assert.equal(found.matches[0].buyerId, "demo-buyer-e");
  assert.equal(found.matches[0].fit, "strong");
  assert.ok(found.matches.slice(1).every((m) => m.fit === "partial"));
});

test("each wrong field is refused with its own reason", () => {
  for (const [changes, field] of [
    [{ destination: "Kigali" }, "destination"],
    [{ commodity: "tea" }, "commodity"],
    [{ quantityKg: 0 }, "quantityKg"],
    [{ quantityKg: Number.NaN }, "quantityKg"],
    [{ quantityKg: "500" }, "quantityKg"],
    [{ quantityKg: MAX_KG + 1 }, "quantityKg"],
  ]) {
    const refused = searchBuyers(lot(changes), NOW);
    assert.equal(refused.ok, false, JSON.stringify(changes));
    assert.equal(refused.field, field, JSON.stringify(changes));
  }
  assert.equal(searchBuyers(null, NOW).ok, false);
});

test("a draft is never sent, keeps the sender as placeholders, and states its facts", () => {
  const d = draft();
  assert.equal(d.ok, true);
  assert.equal(d.status, "draft_not_sent");
  assert.equal(d.subject, "Request for quotation: 500 kg green coffee for delivery to Nairobi");
  assert.match(d.body, /^To: Mvuli Roasting House \(specialty roastery, Nairobi, Kenya\)\nFrom: \[Your business name\]/);
  assert.match(d.body, /- Quantity: 500 kg \(about 8.3 bags\)/);
  assert.match(d.body, /- Ready to leave: Saturday,? 12 December 2026/);
  assert.match(d.body, /- Handling: moisture protection liners/);
  assert.match(d.body, /\[Your contact details\]$/);
  assert.ok(d.reviewNotes.some((n) => /not sent it, and cannot/.test(n)));
  assert.ok(d.reviewNotes.some((n) => /fictional/.test(n)));
  assert.ok(!/@|\+\d|https?:/.test(d.body), "The draft carries a contact detail or link.");
});

test("a draft is refused for an unknown buyer, a buyer that does not match, or a bad date or handling", () => {
  for (const [changes, field] of [
    [{ buyerId: "acme" }, "buyerId"],
    [{ buyerId: "demo-buyer-b" }, "buyerId"],
    [{ buyerId: "demo-buyer-f" }, "buyerId"],
    [{ shipDate: "2026-02-30" }, "shipDate"],
    [{ shipDate: addDays(TODAY, -1) }, "shipDate"],
    [{ shipDate: addDays(TODAY, MAX_DAYS_AHEAD + 1) }, "shipDate"],
    [{ handling: ["gold_plating"] }, "handling"],
    [{ handling: "moisture_protection" }, "handling"],
    [{ commodity: "tea" }, "commodity"],
  ]) {
    const refused = draft(changes);
    assert.equal(refused.ok, false, JSON.stringify(changes));
    assert.equal(refused.field, field, JSON.stringify(changes));
  }
  assert.match(draft({ buyerId: "demo-buyer-b" }).reason, /Buys roasted coffee only/);
  assert.match(draft({ buyerId: "demo-buyer-f" }).reason, /receives in Mombasa only/);
  assert.equal(draft({ shipDate: TODAY }).ok, true);
  assert.equal(draft({ handling: undefined }).ok, true);
});

test("the profile says what the site cannot do, and dates are East Africa Time", () => {
  const profile = getBuyerExchangeProfile(NOW);
  assert.ok(profile.cannotDo.some((c) => /Send an RFQ/.test(c)));
  assert.ok(profile.cannotDo.some((c) => /contact real buyers/.test(c)));
  assert.equal(profile.today.date, "2026-12-05");
  assert.equal(getBuyerExchangeProfile(new Date("2026-12-31T22:30:00Z")).today.date, "2027-01-01");
});
