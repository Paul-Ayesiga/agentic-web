// The co-op's data rules: what the partner may see, unknown orders, and dates that never drift.
import assert from "node:assert/strict";
import test from "node:test";

import { addDays, BAG_KG, getBusinessProfile, getOrder, listOrders, LOGISTICS, ORDER_IDS, todayIso } from "../public/sme-core.js";

test("every partner request fits the consent card and carries no buyer, price or order number", () => {
  for (const order of listOrders().orders) {
    const r = order.partnerRequest;
    assert.ok(r.length < 140, `${order.id}: ${r.length} characters.`);
    assert.ok(!r.includes(order.buyer.replace(" (fictional)", "")), `${order.id} names the buyer.`);
    assert.ok(!r.includes(order.id), `${order.id} carries the order number.`);
    assert.ok(!/\$|USD|price/i.test(r), `${order.id} carries a price.`);
    assert.ok(r.includes(order.shipDate.date) && r.includes(`${order.weightKg} kg`) && r.includes(order.destination.city));
  }
});

test("an order's numbers add up", () => {
  for (const o of listOrders().orders) {
    assert.equal(o.weightKg, o.bags * BAG_KG);
    assert.equal(o.valueMinor, o.weightKg * o.pricePerKgMinor);
    assert.ok(Number.isInteger(o.valueMinor));
  }
});

test("get_order finds by number, case and spaces aside, and refuses anything else", () => {
  assert.equal(getOrder({ orderId: " nb-1042 " }).order.id, "NB-1042");
  for (const input of [{ orderId: "NB-9999" }, { orderId: "" }, {}, null]) {
    const refused = getOrder(input);
    assert.equal(refused.ok, false);
    assert.equal(refused.field, "orderId");
  }
  assert.deepEqual(ORDER_IDS, listOrders().orders.map((o) => o.id));
});

test("dates are East Africa Time calendar days, whatever the clock", () => {
  // 22:30 UTC on 31 Dec is already 1 Jan in Kampala.
  const lateUtc = new Date("2026-12-31T22:30:00Z");
  assert.equal(todayIso(lateUtc), "2027-01-01");
  assert.equal(getBusinessProfile(lateUtc).today.date, "2027-01-01");
  assert.equal(getBusinessProfile(lateUtc).today.weekday, "Friday");
  assert.equal(addDays("2027-02-27", 2), "2027-03-01");
  const order = getOrder({ orderId: "NB-1042" }, lateUtc).order;
  assert.equal(order.shipDate.date, "2027-01-04");
});

test("the estimate link opens the partner's page with the shipment filled in", () => {
  const o = getOrder({ orderId: "NB-1044" }).order;
  const url = new URL(o.estimateLink);
  assert.equal(url.origin + "/", LOGISTICS.site);
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    destination: "Nairobi", commodity: "roasted_coffee", weightKg: "300", shipDate: o.shipDate.date, handling: "moisture_protection,temperature_log",
  });
});
