// The Trade Dossier's rules, fed the partners' real results: each partner core computes exactly what its card would
// send for the example brief. Anything of the wrong shape is refused, and the flags come only from what was received.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { estimateRouteQuote } from "../../logistics/public/logistics-core.js";
import { draftRfq, searchBuyers } from "../../buyer/public/buyer-core.js";
import { assessReadiness } from "../../tradeready/public/tradeready-core.js";
import { exampleBrief, saveDraft } from "../public/desk-core.js";
import { acceptPartnerResult, clearDossier, composeDossier, saveRfqReview } from "../public/dossier-core.js";

const NOW = new Date("2026-12-05T09:00:00Z");
const brief = exampleBrief(NOW);
const lot = { destination: "Nairobi", commodity: brief.commodity, quantityKg: brief.quantityKg, shipDate: brief.shipDate };
const logistics = () => estimateRouteQuote({ origin: "Kampala", destination: "Nairobi", commodity: brief.commodity, weightKg: brief.quantityKg, shipDate: brief.shipDate, handling: brief.handling }, NOW);
const buyers = () => {
  const search = searchBuyers(lot, NOW);
  return { search, draft: draftRfq({ ...lot, buyerId: search.matches[0].buyerId, handling: brief.handling }, NOW) };
};
const readiness = () => assessReadiness(lot, NOW);
const all = () => {
  for (const [id, result] of [["logistics", logistics()], ["buyers", buyers()], ["tradeready", readiness()]]) assert.deepEqual(acceptPartnerResult(id, result, NOW), { ok: true });
};

beforeEach(() => {
  saveDraft(brief);
  clearDossier();
});

test("with no partner asked, every part says so and nothing is filled in", () => {
  const d = composeDossier(NOW);
  assert.equal(d.ready, true);
  assert.equal(d.demo, true);
  for (const part of ["logistics", "buyers", "readiness"]) assert.equal(d.sections[part].state, "not_asked");
  assert.equal(d.sections.rfq.state, "not_drafted");
  assert.deepEqual(d.flags.map((f) => f.kind), ["missing", "missing", "missing"]);
});

test("an incomplete brief gives no dossier, only what is missing", () => {
  saveDraft({ ...brief, quantityKg: "" });
  const d = composeDossier(NOW);
  assert.equal(d.ready, false);
  assert.equal(d.issues[0].field, "quantityKg");
});

test("the partners' real results make every part ready, keeping their own labels and caveats", () => {
  all();
  const d = composeDossier(NOW);
  for (const part of ["logistics", "buyers", "readiness"]) assert.equal(d.sections[part].state, "ready");
  assert.ok(d.sections.logistics.options.length > 0);
  assert.match(d.sections.logistics.notice, /DEMO|SYNTHETIC|ILLUSTRATIVE/i);
  assert.ok(d.sections.buyers.matches.length > 0);
  // Each partner's own assumptions and caveats, word for word.
  const texts = d.flags.map((f) => f.text);
  for (const a of logistics().assumptions) assert.ok(texts.includes(a), `Lost: ${a}`);
  for (const c of buyers().search.caveats) assert.ok(texts.includes(c), `Lost: ${c}`);
  // Every unknown is one of TradeReady's own open lines, with its sources, never resolved here.
  const open = readiness().items.filter((i) => i.status === "unknown" || i.status === "source_check_needed");
  const unknowns = d.flags.filter((f) => f.kind === "unknown");
  assert.equal(unknowns.length, open.length);
  for (const [n, item] of open.entries()) {
    assert.ok(unknowns[n].text.startsWith(item.title));
    assert.deepEqual(unknowns[n].sources.map((s) => s.url), item.sources.map((s) => s.url));
  }
  // The RFQ is a draft nobody sent, with the partner's placeholders still to fill.
  assert.equal(d.sections.rfq.state, "draft");
  assert.equal(d.sections.rfq.sent, false);
  assert.deepEqual(d.sections.rfq.placeholdersLeft, ["[Your business name]", "[Your name]", "[Your contact details]"]);
  assert.ok(d.flags.some((f) => f.kind === "risk" && f.text.startsWith("The RFQ still has placeholders")));
});

test("the private value is compared with TradeReady's certificate-of-origin line, citing that line's sources", () => {
  all();
  const line = readiness().items.find((i) => i.id === "certificate_of_origin");
  const over = composeDossier(NOW).flags.find((f) => f.text.startsWith("The private declared value"));
  assert.equal(over.kind, "risk");
  assert.match(over.text, /UGX 9,600,000 \(about USD 2,240\.12 at Bank of Uganda's rate of 2026-12-04\), is over USD 2,000/);
  assert.ok(!over.text.includes("within 5%"));
  assert.deepEqual(over.sources.map((s) => s.url), line.sources.map((s) => s.url));
  saveDraft({ ...brief, declaredValueMinor: 150000, declaredValueCurrency: "USD" });
  const within = composeDossier(NOW).flags.find((f) => f.text.startsWith("The private declared value"));
  assert.equal(within.kind, "assumption");
  assert.match(within.text, /USD 1,500\.00, is within USD 2,000/);
  // Near the limit, a converted value says the rate on the day may change the answer.
  saveDraft({ ...brief, declaredValueMinor: 8700000, declaredValueCurrency: "UGX" });
  const near = composeDossier(NOW).flags.find((f) => f.text.startsWith("The private declared value"));
  assert.equal(near.kind, "risk");
  assert.match(near.text, /within 5% of the limit/);
  saveDraft({ ...brief, declaredValueMinor: null });
  assert.equal(composeDossier(NOW).flags.find((f) => f.text.startsWith("The private declared value")), undefined);
});

test("a result for another brief is not used", () => {
  all();
  saveDraft({ ...brief, quantityKg: 800 });
  const d = composeDossier(NOW);
  for (const part of ["logistics", "buyers", "readiness"]) assert.equal(d.sections[part].state, "other_brief");
  assert.equal(d.sections.rfq.state, "not_drafted");
  assert.equal(d.flags.filter((f) => f.kind === "missing").length, 3);
});

test("a result of the wrong shape, or one claiming real data, is refused and never kept", () => {
  const cases = [
    ["logistics", { ...logistics(), demo: false }],
    ["logistics", { ...logistics(), options: [{ ...logistics().options[0], totalMinor: -1 }] }],
    ["buyers", (() => { const b = buyers(); b.search.matches[0] = { ...b.search.matches[0], recordType: "verified" }; return b; })()],
    ["buyers", (() => { const b = buyers(); b.draft = { ...b.draft, status: "sent" }; return b; })()],
    ["tradeready", (() => { const r = readiness(); r.items[0].sources = [{ ...r.items[0].sources[0], url: "http://example.com" }]; return r; })()],
    ["tradeready", (() => { const r = readiness(); r.items[0].status = "required_by_law"; return r; })()],
    ["tradeready", { ok: false, reason: "No." }],
    ["nobody", logistics()],
  ];
  for (const [id, result] of cases) assert.equal(acceptPartnerResult(id, result, NOW).ok, false, `Kept a bad ${id} result.`);
  const d = composeDossier(NOW);
  for (const part of ["logistics", "buyers", "readiness"]) assert.equal(d.sections[part].state, "not_asked");
});

test("a refused or absent draft keeps the buyer matches, with no RFQ", () => {
  acceptPartnerResult("buyers", { search: buyers().search, draft: { ok: false, reason: "No buyer." } }, NOW);
  const d = composeDossier(NOW);
  assert.equal(d.sections.buyers.state, "ready");
  assert.equal(d.sections.rfq.state, "not_drafted");
});

test("the visitor's RFQ edits and review apply only to the same draft, and nothing is ever sent", () => {
  all();
  const { rfq } = composeDossier(NOW).sections;
  const body = rfq.body.replace("[Your business name]", "Nile Bean Co-op").replace("[Your name]", "A. Seller").replace("[Your contact details]", "by phone");
  const subject = rfq.subject.replace("[Your business name]", "Nile Bean Co-op");
  saveRfqReview({ buyerId: rfq.buyerId, subject, body, reviewed: true }, NOW);
  const reviewed = composeDossier(NOW);
  assert.equal(reviewed.sections.rfq.state, "reviewed");
  assert.equal(reviewed.sections.rfq.edited, true);
  assert.equal(reviewed.sections.rfq.reviewedAt, NOW.toISOString());
  assert.equal(reviewed.sections.rfq.sent, false);
  assert.deepEqual(reviewed.sections.rfq.placeholdersLeft, []);
  assert.ok(!reviewed.flags.some((f) => f.text.startsWith("The RFQ still has placeholders")));
  saveRfqReview({ buyerId: "someone-else", subject: "x", body: "y", reviewed: true }, NOW);
  assert.equal(composeDossier(NOW).sections.rfq.state, "draft");
});
