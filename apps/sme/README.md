# Nile Bean Co-op — TradeBridge SME demo

A fictional coffee co-op in Kampala. Its page lists sample buyer orders. Its assistant reads them, and with the visitor's consent asks **TradeBridge Logistics**, a separate agentic website, for illustrative delivery prices. Every step either assistant takes shows under **What the assistants did**, from the runtime's own trace. The orders, buyers and prices are synthetic demonstration data.

## Run it

```sh
pnpm install
pnpm --filter tradebridge-logistics build && pnpm --filter tradebridge-logistics serve   # http://localhost:8082
pnpm --filter tradebridge-sme build && pnpm --filter tradebridge-sme serve               # http://127.0.0.1:8080
```

Open http://127.0.0.1:8080, open **Settings → AI model** in the assistant, and connect a provider: an Anthropic key with `claude-haiku-4-5`, or Otari. The key stays in this browser.

`pnpm test` builds the site and runs the tests (data rules, the agent network with the real runtime and a scripted model, and the published artifacts). `pnpm network:check` checks the network, and `pnpm check:partner` checks that the logistics site accepts calls from this origin.

## Linked site

- **Partner:** TradeBridge Logistics, network `http://localhost:8082/tradebridge_logistics` (its https address once hosted). On one machine the two sites run under different host names, `127.0.0.1` and `localhost`, because cookies ignore the port: on one host name the runtime's key cookie would reach the other site. Both servers bind to `127.0.0.1`; `--open-as` changes only the URL they print.
- **The consent card** names TradeBridge Logistics and shows the request before anything is sent. **Allow** sends it once, **Decline** sends nothing, and **Always allow** skips the card for every partner on that host until the page is reloaded.
- **A request** is one line, under 140 characters, built by the site for each order, such as `Estimate delivery: 20 bags (1200 kg) green coffee, Kampala to Nairobi, leaving 2026-12-08, with moisture protection.` It holds no buyer name, price or order number. The assistant is told never to put names, emails, phone numbers or booking codes in a request, but the runtime does not filter it, so the visitor checks it on the card. The order page shows the same line before the visitor asks.
- **Where it runs:** the partner's agent network runs in this browser, on the visitor's AI key. It can use only the two reads the partner's bridge shares with this origin, the route catalogue and the estimate. They run in a hidden frame on the partner's origin. A call costs more than the card's token estimate, because the partner's agent makes its own model calls.
- **Writes:** none. The partner shares no writes, and nothing is booked or paid.
- **Full estimate:** the chat gets only the partner's text answer. For the full breakdown, the inspector and the order page link to the partner's page with the shipment filled in. That page works out its own estimate from its own rules.
