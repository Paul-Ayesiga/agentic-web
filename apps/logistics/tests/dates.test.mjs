// Dates must read the same in every time zone: the vendor's phone, a judge's laptop in California, the CI box in UTC.
// Each zone runs in its own Node process, because a process reads TZ once.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";

const ZONES = ["Africa/Kampala", "UTC", "America/Los_Angeles", "Pacific/Pago_Pago", "Pacific/Kiritimati"];
// 22:30 UTC on 5 December is 01:30 on 6 December in East Africa Time, and still the 5th west of UTC.
const NOW = "2026-12-05T22:30:00.000Z";

const probe = `
const ui = "../../packages/ui/src";
const format = await import(ui + "/lib/format.ts");
const dates = await import(ui + "/kit/date-picker/dates.ts");
const core = await import("./public/logistics-core.js");
const now = new Date("${NOW}");
const quote = core.estimateRouteQuote({ origin: "Kampala", destination: "Nairobi", commodity: "green_coffee", weightKg: 600, shipDate: "2026-12-06" }, now);
console.log(JSON.stringify({
  coreToday: core.todayIso(now),
  pickerToday: dates.localToday(now, core.TIME_ZONE),
  latestShipDate: core.getLogisticsProfile(now).latestShipDate,
  day: format.formatDate("2026-12-07"),
  month: format.formatMonth("2026-12"),
  yearEnd: [core.addDays("2026-12-31", 1), dates.addDays("2026-12-31", 1)],
  dstWeek: [core.addDays("2026-03-07", 2), dates.addDays("2026-11-01", 1)],
  quoteOk: quote.ok,
  shipDate: quote.request?.shipDate,
  arrivals: quote.options?.map((o) => o.estimatedArrival),
  stamp: format.formatDateTime("2026-12-05T11:05:00.000Z"),
}));
`;

function run(TZ) {
  const out = execFileSync(process.execPath, ["--input-type=module", "-e", probe], {
    cwd: new URL("..", import.meta.url),
    env: { ...process.env, TZ, LANG: "en_US.UTF-8", LC_ALL: "en_US.UTF-8" },
    encoding: "utf8",
  });
  return JSON.parse(out);
}

const results = Object.fromEntries(ZONES.map((zone) => [zone, run(zone)]));

test("calendar days and today in East Africa Time are the same in every time zone", () => {
  const { stamp: _, ...kampala } = results["Africa/Kampala"];
  assert.equal(kampala.coreToday, "2026-12-06");
  assert.equal(kampala.pickerToday, "2026-12-06");
  assert.deepEqual(kampala.latestShipDate, { date: "2027-03-06", weekday: "Saturday" });
  assert.equal(kampala.day, "Dec 7, 2026");
  assert.equal(kampala.month, "December 2026");
  assert.deepEqual(kampala.yearEnd, ["2027-01-01", "2027-01-01"]);
  assert.deepEqual(kampala.dstWeek, ["2026-03-09", "2026-11-02"]);
  assert.equal(kampala.quoteOk, true);
  assert.deepEqual(kampala.shipDate, { date: "2026-12-06", weekday: "Sunday" });
  for (const zone of ZONES) {
    const { stamp: _stamp, ...rest } = results[zone];
    assert.deepEqual(rest, kampala, zone);
  }
});

test("an instant is shown on the reader's clock with its zone named", () => {
  assert.equal(results["Africa/Kampala"].stamp, "Dec 5, 2026, 2:05 PM GMT+3");
  assert.equal(results["America/Los_Angeles"].stamp, "Dec 5, 2026, 3:05 AM PST");
  assert.equal(results["Pacific/Kiritimati"].stamp, "Dec 6, 2026, 1:05 AM GMT+14");
  assert.equal(results.UTC.stamp, "Dec 5, 2026, 11:05 AM UTC");
});
