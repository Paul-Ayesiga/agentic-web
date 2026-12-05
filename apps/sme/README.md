# Nile Bean Co-op — TradeBridge SME demo

A fictional coffee co-op in Kampala. Its page lists sample buyer orders. Its assistant reads them, and with the visitor's consent asks **TradeBridge Logistics**, a separate agentic website, for illustrative delivery prices. Every step either assistant takes shows under **What the assistants did**, from the runtime's own trace. The orders, buyers and prices are synthetic demonstration data.

## Run it

Live: https://tradebridge-sme.tradebridge-logistics.workers.dev, calling https://tradebridge-logistics.tradebridge-logistics.workers.dev.

```sh
pnpm install
pnpm --filter tradebridge-sme build && pnpm --filter tradebridge-sme serve   # http://127.0.0.1:8080, calls the hosted logistics site
pnpm --filter tradebridge-sme cf:deploy                                      # tests, then deploys to Cloudflare
```

Open the site, open **Settings → AI model** in the assistant, and connect a provider: an Anthropic key with `claude-haiku-4-5`, or Otari. The key stays in this browser.

`pnpm test` builds the site and runs the tests (data rules, the agent network with the real runtime and a scripted model, the published artifacts, the record link, and the conformance cases in `tests/conformance.test.mjs`: an origin outside `allowed_peers`, an unknown network name, a composition cycle, over-budget calls, the visitor's key reaching only the visitor's router, a partner unable to change that router, and private context staying with the caller). `pnpm network:check` checks the network, and `pnpm check:partner` checks that the logistics site accepts calls from the hosted origin.

## Linked site

- **Partner:** TradeBridge Logistics, network `https://tradebridge-logistics.tradebridge-logistics.workers.dev/tradebridge_logistics`. Its bridge accepts exactly two callers: this hosted site and `http://127.0.0.1:8080` for local development. To link a partner served on this machine instead, serve it with `--open-as localhost` (port 8082) and put its URL in the .hocon, `allowed_peers` and `sme-core.js`: the two sites need different host names, because cookies ignore the port and on one host name the runtime's key cookie would reach the other site.
- **The consent card** names TradeBridge Logistics and shows the request before anything is sent. **Allow** sends it once, **Decline** sends nothing, and **Always allow** skips the card for every partner on that host until the page is reloaded.
- **A request** is one line, under 140 characters, built by the site for each order, such as `Estimate delivery: 20 bags (1200 kg) green coffee, Kampala to Nairobi, leaving 2026-12-08, with moisture protection.` It holds no buyer name, price or order number. The assistant is told never to put names, emails, phone numbers or booking codes in a request, but the runtime does not filter it, so the visitor checks it on the card. The order page shows the same line before the visitor asks.
- **Where it runs:** the partner's agent network runs in this browser, on the visitor's AI key. It can use only the two reads the partner's bridge shares with this origin, the route catalogue and the estimate. They run in a hidden frame on the partner's origin. A call costs more than the card's token estimate, because the partner's agent makes its own model calls.
- **Writes:** none. The partner shares no writes, and nothing is booked or paid.
- **Full estimate:** the chat gets only the partner's text answer. Once the partner's agent has estimated an order, the order shows TradeBridge Logistics' own estimate card: its page (`?view=card`) renders it in a frame, from the exact arguments its agent ran with, by its own rules. This site never works out or restates a price. The frame tells this page only its height, and this page accepts that only from the partner's origin. The inspector and the order page also link to the partner's full page with the shipment filled in.
- **Consent modes** (Settings, "Contacting other sites"): **Ask every time** (the default) shows the card for each partner call; **Ask once per site** shows it once per partner until the page is reloaded; **Autopilot** sends partner requests without a card and writes each one in the chat and the inspector. Every mode keeps the `allowed_peers` check, and website writes always ask: the runtime's own confirmation, which no mode skips.
- **History:** the inspector keeps the last 20 questions in this browser (localStorage), with each answer and the partner's whole reply. **Clear history** forgets them.
- **Show this exchange on TradeBridge Logistics:** a partner step links to the partner's page with a record of the exchange in the address after `#`: the request, the partner's steps and its answer, never the visitor's question. Browsers never send that part of an address to a server, so the partner's page shows it only in the visitor's browser, and says it cannot verify it.
