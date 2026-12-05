// The record a visitor carries to the partner site in a link's # fragment (packages/ui/src/agent/record.ts).
import assert from "node:assert/strict";
import { test } from "node:test";

import { readRecord, recordHref } from "../../../packages/ui/src/agent/record.ts";

const record = {
  v: 1, id: "t1-s4", at: "2026-12-05T10:00:00.000Z", from: "TradeBridge Desk", fromHost: "127.0.0.1:8080", to: "TradeBridge Logistics",
  request: "Estimate delivery: 20 bags (1200 kg) green coffee, Kampala to Nairobi — “quoted”",
  answer: "Shared truck USD 636.00, 3–5 days.",
  steps: [{ tool: "website_estimate_route_quote", args: { weightKg: 1200, handling: ["moisture_protection"] }, status: "done" }],
};

test("a record survives the link, non-ASCII text included, and stays out of the query string", () => {
  const href = recordHref("https://logistics.example/", record);
  const url = new URL(href);
  assert.equal(url.search, "");
  assert.deepEqual(readRecord(url.hash), record);
});

test("a malformed or hostile fragment gives nothing, or only checked fields", () => {
  assert.equal(readRecord(""), null);
  assert.equal(readRecord("#agent-record=not-base64!!"), null);
  assert.equal(readRecord(new URL(recordHref("https://x.example/", { ...record, v: 2 })).hash), null);
  assert.equal(readRecord(new URL(recordHref("https://x.example/", { ...record, request: "" })).hash), null);
  const odd = readRecord(new URL(recordHref("https://x.example/", {
    ...record, extra: "<script>", steps: [{ tool: "t", args: { ok: 1, nested: { a: 1 }, fn: [{}] } }, { notool: 1 }],
  })).hash);
  assert.equal("extra" in odd, false);
  assert.deepEqual(odd.steps, [{ tool: "t", args: { ok: 1 }, status: "" }]);
});
