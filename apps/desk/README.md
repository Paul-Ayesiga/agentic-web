# TradeBridge Desk

The caller site of TradeBridge. It works for **Nile Bean Co-op**, a fictional coffee co-op in Kampala. The visitor fills in one trade brief: where the coffee goes, what it is, how much, when it leaves, any extra care, and a private value. They can fill it in on the page or describe it to the assistant in their own words. With the visitor's consent, the Desk's assistant then asks **TradeBridge Logistics**, a separate agentic website, for illustrative delivery prices. Every step either site's agents take shows under **What the assistants did**, from the runtime's own trace. The co-op, its brief and all prices are synthetic demonstration data. Nothing is booked, paid or sent to a buyer.

## Run it

Live: https://tradebridge-desk.tradebridge-logistics.workers.dev, calling https://tradebridge-logistics.tradebridge-logistics.workers.dev.

```sh
pnpm install
pnpm --filter tradebridge-desk build && pnpm --filter tradebridge-desk serve   # http://127.0.0.1:8080, calls the hosted logistics site
pnpm --filter tradebridge-desk cf:deploy                                       # tests, then deploys to Cloudflare
```

Open the site, open **Settings → AI model** in the assistant, and connect a provider. That can be an Anthropic key with `claude-haiku-4-5`, or Otari. The key stays in this browser.

`pnpm test` builds the site and runs these tests:

- the brief's rules;
- the agent network with the real runtime and a scripted model, including the coordinator's hand-off to `trade_brief_agent`;
- the published artifacts;
- the record link;
- the conformance cases in `tests/conformance.test.mjs`:
  - an origin outside `allowed_peers`;
  - an unknown network name;
  - a composition cycle;
  - over-budget calls;
  - the visitor's key reaching only the visitor's router;
  - a partner unable to change that router;
  - the private value and the co-op's name staying on the Desk.

`pnpm network:check` checks the network. `pnpm check:partner` checks that the logistics site accepts calls from the hosted origin.

## The agent network

`public/tradebridge_desk.hocon` builds the network `tradebridge_desk`, which has two agents:

- **`tradebridge_coordinator`** (front) talks to the visitor. It reads the brief and asks the partner network. It hands work on the brief to the trade brief agent.
- **`trade_brief_agent`** reads the brief and turns the visitor's words into fields. It works out dates such as "next Friday" from today's date in East Africa Time and turns bags into kg. It checks the result once with `validate_trade_brief`. A valid result fills in the form, and the brief shows **Filled in by the assistant**.

The site actions are all local reads: `get_desk_profile`, `get_trade_brief` and `validate_trade_brief`. `public/desk-core.js` holds the brief's rules. The page, the actions and the tests share it, so they cannot disagree. A brief with problems gets every issue back at once.

**Partners** are a list (`PARTNERS` in `desk-core.js`). Each partner is also listed in the .hocon's tools and `link_labels`, and in `allowed_peers` in `agent-manifest.json`. Adding Buyer Exchange or TradeReady means one entry in each of those three places, plus a request line in `validateBrief`.

## Linked site

- **Partner:** TradeBridge Logistics, network `https://tradebridge-logistics.tradebridge-logistics.workers.dev/tradebridge_logistics`. Its bridge accepts exactly two callers: this hosted site, and `http://127.0.0.1:8080` for local development.
  - To link a partner served on this machine instead, serve it with `--open-as localhost` (port 8082). Then put its URL in the .hocon, in `allowed_peers` and in `desk-core.js`.
  - The two sites need different host names. Cookies ignore the port, so on one host name the runtime's key cookie would reach the other site.
- **What a partner gets:** one line under 140 characters, built by the Desk from the brief. For example: `Estimate delivery: 500 kg green coffee, Kampala to Nairobi, leaving 2026-12-12, with moisture protection.`
  - The line holds no co-op name and no declared value. The page shows the same line, under **Only this would be sent**, before the visitor asks.
  - The coordinator is told never to send the value or the co-op's name. The runtime does not filter requests, so the visitor checks the line on the consent card.
- **The consent card** names TradeBridge Logistics and shows the request before anything is sent. **Allow** sends it once and **Decline** sends nothing. **Always allow** skips the card for every partner on that host until the page is reloaded.
- **Where it runs:** the partner's agent network runs in this browser, on the visitor's AI key.
  - It can use only the two reads the partner's bridge shares with this origin: the route catalogue and the estimate. They run in a hidden frame on the partner's origin.
  - A call costs more than the card's token estimate, because the partner's agent makes its own model calls.
- **Writes:** none. The partner shares no writes, and nothing is booked or paid.
- **Full estimate:** the chat gets only the partner's text answer. Once the partner's agent has estimated the brief, the panel shows TradeBridge Logistics' own estimate card.
  - The partner's own page (`?view=card`) renders the card in a frame, from the exact arguments its agent ran with, by its own rules. The Desk never works out or restates a price.
  - The frame tells this page only its height, and this page accepts that only from the partner's origin.
  - **Open in TradeBridge Logistics** opens the partner's full page with the shipment filled in.
- **Consent modes** (Settings, "Contacting other sites"):
  - **Ask every time** (the default) shows the card for each partner call.
  - **Ask once per site** shows it once per partner until the page is reloaded.
  - **Autopilot** sends partner requests without a card, and writes each one in the chat and the inspector.
  - Every mode keeps the `allowed_peers` check. Website writes always ask, through the runtime's own confirmation, which no mode skips.
- **History:** the inspector keeps the last 20 questions in this browser (localStorage), with each answer and the partner's whole reply. **Clear history** forgets them. The brief is also kept in this browser only.
- **Show this exchange on TradeBridge Logistics:** a partner step links to the partner's page, with a record of the exchange in the address after `#`.
  - The record holds the request, the partner's steps and its answer, never the visitor's question.
  - Browsers never send that part of an address to a server, so the partner's page shows the record only in the visitor's browser. That page says it cannot verify the record.

## Differences from the plan, so far

- **One page instead of a workspace shell.** The plan suggests a React shell with navigation. The Desk keeps the existing single page, with the brief on the left and the partner panel on the right (stacked on a phone), and the inspector below. It gains sections as partners are added.
- **Not yet built:** buyer and readiness results, the RFQ draft editor, `dossier_composer`, and the Trade Dossier and PDF export. They are scheduled with Buyer Exchange, TradeReady and the Dossier phase.
