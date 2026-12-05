// The official runtime is copied unchanged, and the static build publishes every agent
// artifact at the path the spec and the skill expect. Run after `vite build` (npm test does).
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";

const app = new URL("../", import.meta.url);
const skillRuntime = new URL("../../../skills/agentify-website/runtime/", import.meta.url);

async function files(dir, prefix = "") {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = `${prefix}${entry.name}`;
    if (entry.isDirectory()) out.push(...await files(new URL(`${entry.name}/`, dir), `${path}/`));
    else out.push(path);
  }
  return out.sort();
}

async function assertSameTree(copy, label) {
  const expected = await files(skillRuntime);
  assert.deepEqual(await files(copy), expected, `${label} has different files from the skill's runtime.`);
  for (const path of expected) {
    assert.ok((await readFile(new URL(path, copy))).equals(await readFile(new URL(path, skillRuntime))), `${label}/${path} was changed.`);
  }
}

test("public/runtime is byte-for-byte the skill's runtime", () => assertSameTree(new URL("public/runtime/", app), "public/runtime"));

test("dist/runtime is byte-for-byte the skill's runtime", () => assertSameTree(new URL("dist/runtime/", app), "dist/runtime"));

const ARTIFACTS = [
  "index.html",
  "agent-manifest.json",
  "tradebridge_desk.network.json",
  "links.json",
  "agent-mcp.json",
  ".well-known/nsdeploy.json",
  ".well-known/nsdeploy-agent.json",
  "site-actions.js",
  "desk-core.js",
  "bridge/action-bridge.html",
  "bridge/agent-manifest.json",
  "bridge/bridge-actions.js",
  "_headers",
];

test("dist publishes every agent artifact, identical to public/", async () => {
  for (const path of ARTIFACTS) {
    assert.ok(existsSync(new URL(`dist/${path}`, app)), `dist/${path} is missing.`);
    if (path !== "index.html") {
      assert.ok((await readFile(new URL(`dist/${path}`, app))).equals(await readFile(new URL(`public/${path}`, app))), `dist/${path} differs from public/${path}.`);
    }
  }
});

test("_headers sets CORS on the public artifacts only, and the sandbox worker CSP", async () => {
  const rules = new Map();
  let path = null;
  for (const line of (await readFile(new URL("public/_headers", app), "utf8")).split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    if (!line.startsWith(" ")) {
      path = line.trim();
      rules.set(path, []);
    } else {
      rules.get(path).push(line.trim());
    }
  }
  const cors = ["/agent-manifest.json", "/tradebridge_desk.network.json", "/links.json", "/agent-mcp.json", "/.well-known/nsdeploy.json", "/.well-known/nsdeploy-agent.json"];
  for (const [rulePath, headers] of rules) {
    const hasCors = headers.includes("Access-Control-Allow-Origin: *");
    assert.equal(hasCors, cors.includes(rulePath), `${rulePath}: CORS only on public artifacts.`);
    assert.ok(!headers.some((h) => /X-Frame-Options|frame-ancestors/i.test(h)), `${rulePath}: the bridge must stay frameable.`);
  }
  assert.deepEqual(rules.get("/runtime/sandbox-worker.js"),
    ["Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'"]);
});

test("the built page carries a strict Content-Security-Policy and no inline script", async () => {
  const html = await readFile(new URL("dist/index.html", app), "utf8");
  const policy = /<meta http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html)?.[1];
  assert.ok(policy, "dist/index.html has no Content-Security-Policy.");
  const directives = Object.fromEntries(policy.split("; ").map((d) => [d.split(" ")[0], d.split(" ").slice(1)]));
  assert.deepEqual(directives["script-src"], ["'self'"]);
  assert.deepEqual(directives["object-src"], ["'none'"]);
  assert.deepEqual(directives["require-trusted-types-for"], ["'script'"]);
  const { allowed_peers: peers } = JSON.parse(await readFile(new URL("public/agent-manifest.json", app), "utf8"));
  assert.deepEqual(directives["frame-src"], ["'self'", ...peers]);
  assert.ok(!policy.includes("*.") && !directives["frame-src"].includes("*"), "The policy has a wildcard host.");
  for (const script of html.match(/<script\b[^>]*>/g) ?? []) assert.match(script, /\bsrc="/, `Inline script: ${script}`);
});

test("the Worker in front of every site redirects plain http to https and serves everything else unchanged", async () => {
  const { default: worker } = await import("../../../packages/ui/build/https-only.js");
  const served = [];
  const env = { ASSETS: { fetch: (request) => { served.push(request.url); return new Response("file"); } } };
  const redirect = worker.fetch(new Request("http://tradebridge-desk.tradebridge-logistics.workers.dev/a?b=1"), env);
  assert.equal(redirect.status, 308);
  assert.equal(redirect.headers.get("location"), "https://tradebridge-desk.tradebridge-logistics.workers.dev/a?b=1");
  assert.equal(await worker.fetch(new Request("https://tradebridge-desk.tradebridge-logistics.workers.dev/"), env).text(), "file");
  assert.equal(await worker.fetch(new Request("http://localhost:8787/"), env).text(), "file");
  assert.deepEqual(served, ["https://tradebridge-desk.tradebridge-logistics.workers.dev/", "http://localhost:8787/"]);
  for (const app of ["desk", "logistics", "buyer", "tradeready"]) {
    const config = await readFile(new URL(`../../${app}/wrangler.jsonc`, import.meta.url), "utf8");
    assert.match(config, /"main": "\.\.\/\.\.\/packages\/ui\/build\/https-only\.js"/, `${app} has no https redirect.`);
    assert.match(config, /"run_worker_first": true/, `${app} serves files before the redirect.`);
  }
});
