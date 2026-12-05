// While an answer streams, the chat formats only what is complete, so no raw markdown flashes before it turns into
// formatting. Shared by all four sites (packages/ui/src/agent/live-answer.ts).
import assert from "node:assert/strict";
import { test } from "node:test";

const { settledMarkdown } = await import("../../../packages/ui/src/agent/settled-markdown.ts");

test("half a bold or code span is held back until it closes", () => {
  assert.equal(settledMarkdown("The cheapest is **shared tr"), "The cheapest is ");
  assert.equal(settledMarkdown("The cheapest is **shared truck**, then `air"), "The cheapest is **shared truck**, then ");
  assert.equal(settledMarkdown("The cheapest is *"), "The cheapest is ");
  assert.equal(settledMarkdown("Done: **shared truck**."), "Done: **shared truck**.");
});

test("a table shows only once its header and divider are in, and never a half row", () => {
  assert.equal(settledMarkdown("Prices:\n| Option | Price |"), "Prices:\n");
  assert.equal(settledMarkdown("Prices:\n| Option | Price |\n|---"), "Prices:\n");
  assert.equal(settledMarkdown("Prices:\n| Option | Price |\n|---|---|\n| Truck | USD 3"), "Prices:\n| Option | Price |\n|---|---|\n");
});

test("a heading, list marker or code fence still arriving waits for its line", () => {
  assert.equal(settledMarkdown("Intro\n## Pap"), "Intro\n");
  assert.equal(settledMarkdown("Intro\n- "), "Intro\n");
  assert.equal(settledMarkdown("Intro\n- Certificate of or"), "Intro\n- Certificate of or");
  assert.equal(settledMarkdown("Intro\n```"), "Intro\n");
});
