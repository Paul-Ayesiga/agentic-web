// TradeReady's rules: every line rests on an official page or says it needs verification, only the visitor's
// answers mark a line prepared, and every wrong input is refused.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  CHECKED_AT,
  ITEMS,
  MAX_DAYS_AHEAD,
  MAX_KG,
  NEEDS_VERIFICATION,
  QUESTIONS,
  SOURCES,
  STATUSES,
  addDays,
  assessReadiness,
  findSources,
  getTradeReadyProfile,
  todayIso,
} from "../public/tradeready-core.js";

const NOW = new Date("2026-12-05T09:00:00Z");
const TODAY = todayIso(NOW);
const lot = (changes = {}) => ({ destination: "Nairobi", commodity: "green_coffee", quantityKg: 500, shipDate: addDays(TODAY, 7), ...changes });
const assess = (changes) => assessReadiness(lot(changes), NOW);
const line = (result, id) => result.items.find((i) => i.id === id);
// Official government or intergovernmental hosts only: Uganda, Kenya and the EAC.
const OFFICIAL_HOST = /(^|\.)(go\.ug|go\.ke|eac\.int)$/;

test("every source is an official https page with its agency, what it says and the date it was read", () => {
  assert.ok(SOURCES.length >= 10);
  assert.equal(new Set(SOURCES.map((s) => s.id)).size, SOURCES.length);
  for (const s of SOURCES) {
    const url = new URL(s.url);
    assert.equal(url.protocol, "https:", s.id);
    assert.match(url.hostname, OFFICIAL_HOST, `${s.id} is not on an official host.`);
    for (const key of ["agency", "title", "says"]) assert.ok(s[key].length > 10, `${s.id} has no ${key}.`);
  }
  assert.match(CHECKED_AT, /^\d{4}-\d{2}-\d{2}$/);
});

test("every line cites known sources, and a line without one is never settled", () => {
  const ids = new Set(SOURCES.map((s) => s.id));
  for (const item of ITEMS) {
    for (const id of item.sources) assert.ok(ids.has(id), `${item.id} cites unknown source ${id}.`);
    assert.ok(item.question || item.fixedStatus, `${item.id} has neither a question nor a fixed status.`);
    if (item.sources.length === 0) assert.equal(item.fixedStatus, "source_check_needed", item.id);
    if (item.fixedStatus) assert.ok(["unknown", "source_check_needed"].includes(item.fixedStatus), item.id);
  }
  // Every source is used by some line, so the catalogue holds nothing the checklist does not rest on.
  for (const s of SOURCES) assert.ok(ITEMS.some((i) => i.sources.includes(s.id)), `${s.id} is not used.`);
});

test("with no answers, nothing is prepared and the open questions say they need verification", () => {
  const r = assess();
  assert.equal(r.ok, true);
  assert.match(r.notice, /NOT LEGAL ADVICE/);
  assert.ok(r.items.every((i) => STATUSES.includes(i.status)));
  assert.equal(r.summary.prepared, 0);
  assert.equal(line(r, "export_ban_check").status, "unknown");
  assert.equal(line(r, "kenya_standards").status, "source_check_needed");
  assert.equal(line(r, "kenya_coffee_licence").status, "source_check_needed");
  for (const id of ["export_ban_check", "kenya_standards", "kenya_coffee_licence"]) {
    assert.ok(line(r, id).caveats.some((c) => c.startsWith(NEEDS_VERIFICATION)), id);
  }
  assert.equal(line(r, "coffee_export_licence").status, "user_input_needed");
  assert.equal(line(r, "coffee_export_licence").sources[0].checkedAt, CHECKED_AT);
  assert.equal(r.request.shipDate.daysFromToday, 7);
  assert.ok(!JSON.stringify(r).includes("required_by_law"), "No line may claim to be required by law.");
});

test("only the visitor's yes marks a line prepared, and it says the site did not check it", () => {
  const r = assess({ answers: { coffee_export_licence: "yes", phytosanitary_certificate: "no", quality_certificate: "not_sure" } });
  const licence = line(r, "coffee_export_licence");
  assert.equal(licence.status, "prepared");
  assert.equal(licence.nextStep, null);
  assert.ok(licence.caveats.some((c) => /has not checked it/.test(c)));
  assert.equal(line(r, "phytosanitary_certificate").status, "user_input_needed");
  assert.equal(line(r, "quality_certificate").status, "user_input_needed");
  assert.equal(r.summary.prepared, 1);
});

test("a line that no source settles cannot be answered away", () => {
  for (const id of ["export_ban_check", "kenya_standards", "kenya_coffee_licence"]) {
    const refused = assess({ answers: { [id]: "yes" } });
    assert.equal(refused.ok, false, id);
    assert.equal(refused.field, "answers");
  }
});

test("the value answer picks which certificate of origin the line describes", () => {
  assert.match(line(assess(), "certificate_of_origin").applicability, /does not know the lot's value/);
  assert.match(line(assess({ answers: { value_at_most_usd_2000: "yes" } }), "certificate_of_origin").applicability, /Simplified Certificate of Origin.*does not exempt Kenyan VAT/);
  assert.match(line(assess({ answers: { value_at_most_usd_2000: "no" } }), "certificate_of_origin").applicability, /ASYCUDA World/);
  assert.ok(QUESTIONS.some((q) => q.id === "value_at_most_usd_2000"));
});

test("roasted coffee lines say no separate roasted-coffee procedure was found", () => {
  const r = assess({ commodity: "roasted_coffee" });
  assert.ok(line(r, "quality_certificate").caveats.some((c) => /roasted coffee/.test(c)));
  assert.ok(!line(assess(), "quality_certificate").caveats.some((c) => /roasted coffee/.test(c)));
});

test("each wrong field is refused with its own reason, and the ship date is optional", () => {
  for (const [changes, field] of [
    [{ destination: "Kigali" }, "destination"],
    [{ commodity: "tea" }, "commodity"],
    [{ quantityKg: 0 }, "quantityKg"],
    [{ quantityKg: "500" }, "quantityKg"],
    [{ quantityKg: MAX_KG + 1 }, "quantityKg"],
    [{ shipDate: "2026-02-30" }, "shipDate"],
    [{ shipDate: addDays(TODAY, -1) }, "shipDate"],
    [{ shipDate: addDays(TODAY, MAX_DAYS_AHEAD + 1) }, "shipDate"],
    [{ answers: { coffee_export_licence: "maybe" } }, "answers"],
    [{ answers: ["yes"] }, "answers"],
  ]) {
    const refused = assess(changes);
    assert.equal(refused.ok, false, JSON.stringify(changes));
    assert.equal(refused.field, field, JSON.stringify(changes));
  }
  assert.equal(assessReadiness(null, NOW).ok, false);
  const undated = assess({ shipDate: undefined });
  assert.equal(undated.ok, true);
  assert.equal(undated.request.shipDate, null);
  assert.equal(assess({ destination: " mombasa, kenya " }).request.destination, "Mombasa, Kenya");
});

test("find_sources gives one line's sources, or the whole catalogue with the lines no source settles", () => {
  const one = findSources({ itemId: "kenya_plant_import_permit" });
  assert.deepEqual(one.sources.map((s) => s.id), ["kephis-plant-import-permit", "kephis-phytosanitary-services"]);
  assert.deepEqual(one.needsVerification, []);
  const all = findSources();
  assert.equal(all.sources.length, SOURCES.length);
  assert.deepEqual(all.needsVerification.map((n) => n.id), ["export_ban_check", "kenya_coffee_licence", "kenya_standards"]);
  assert.equal(findSources({ itemId: "visa" }).field, "itemId");
});

test("the profile says what the site cannot do, and dates are East Africa Time", () => {
  const profile = getTradeReadyProfile(NOW);
  assert.ok(profile.cannotDo.some((c) => /legal advice/.test(c)));
  assert.ok(profile.cannotDo.some((c) => /Apply for, issue or check/.test(c)));
  assert.equal(profile.today.date, "2026-12-05");
  assert.equal(getTradeReadyProfile(new Date("2026-12-31T22:30:00Z")).today.date, "2027-01-01");
});

test("the page never puts the visitor's answers in a link", async () => {
  const hook = await readFile(new URL("../src/check/useChecklist.ts", import.meta.url), "utf8");
  const fromLink = hook.slice(hook.indexOf("function fromLink"), hook.indexOf("const args"));
  assert.ok(!/answers/.test(fromLink), "fromLink reads answers from the address.");
});

test("a buyer abroad adds labelled demo lines, never sourced ones, and sets the Kenya import lines aside", () => {
  const lot = { destination: "Mombasa", commodity: "green_coffee", quantityKg: 6000 };
  const kenya = assessReadiness(lot, NOW);
  assert.equal(kenya.request.sellingTo, null);
  assert.ok(kenya.items.every((i) => i.demo === false));

  const germany = assessReadiness({ ...lot, sellingTo: " Germany " }, NOW);
  assert.equal(germany.request.sellingTo, "Germany");
  const demos = germany.items.filter((i) => i.demo);
  assert.deepEqual(demos.map((i) => i.id), ["abroad_transit", "abroad_sea_freight", "abroad_origin", "eu_deforestation", "eu_lab_tests"]);
  for (const i of demos) {
    assert.equal(i.status, "source_check_needed");
    assert.equal(i.sources.length, 0);
    assert.match(i.caveats[0], /^Demo example/);
  }
  assert.equal(germany.items.find((i) => i.id === "kenya_plant_import_permit").status, "not_applicable");
  assert.equal(germany.items.find((i) => i.id === "kenya_plant_import_permit").question, null);
  assert.match(germany.method, /demo examples/);

  for (const [to, id] of [["japan", "jp_import_notification"], ["uae", "uae_food_registration"], ["usa", "us_prior_notice"], ["canada", "ca_sfc_licence"]]) {
    const ids = assessReadiness({ ...lot, sellingTo: to }, NOW).items.map((i) => i.id);
    assert.ok(ids.includes(id), to);
    assert.ok(!ids.includes("eu_deforestation"), to);
  }
  assert.equal(assessReadiness({ ...lot, sellingTo: "Mars" }, NOW).field, "sellingTo");
});
