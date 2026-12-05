# TradeBridge Desk

The caller site of TradeBridge. It works for **Nile Bean Co-op**, a fictional coffee co-op in Kampala. The visitor fills in one trade brief: where the coffee goes, what it is, how much, when it leaves, any extra care, and a private value. They can fill it in on the page or describe it to the assistant in their own words. With the visitor's consent, the Desk's assistant then asks three separate agentic websites: **TradeBridge Logistics** for illustrative delivery prices, **TradeBridge Buyer Exchange** for fictional sample buyers and a request for quotation (RFQ) drafted for review, and **TradeBridge TradeReady** for a document checklist linked to official sources. Every step any site's agents take shows under **What the assistants did**, from the runtime's own trace. The co-op, its brief, the prices and the buyers are synthetic demonstration data. Nothing is booked, paid or sent to a buyer.

The page is three plain steps, written for a seller rather than a developer:

1. **Your coffee:** four questions (where to, what kind, how much in bags or kilograms, when), with extra care and the private value folded under **More details**.
2. **Answers:** the visitor sees who would be asked and what they would get, and presses **Ask them**. Three short headlines (cheapest transport, possible buyers, papers) lead, and each partner's own card follows. **Draft a message** asks Buyer Exchange to draft a message to the best match.
3. **Summary:** the Trade Dossier, to print or save as a PDF.

The assistant is a helper, not the front door: **Ask a question** opens it in a side panel (the shared `AssistantPanel`), and it can do every step for the visitor. **How it works** shows the partner sites and the assistants' log. Prices show in UGX, KES or USD, chosen in the header.

The steps work without an AI key. **Ask them** loads each partner's own card page with the shipment in its link, after the visitor has seen what it holds; no agent is involved, and the page does not say one was. When the assistant asks a partner instead, the card comes from exactly what that partner's agent ran.

## Run it

Live: https://tradebridge-desk.tradebridge-logistics.workers.dev, calling https://tradebridge-logistics.tradebridge-logistics.workers.dev, https://tradebridge-buyers.tradebridge-logistics.workers.dev and https://tradebridge-tradeready.tradebridge-logistics.workers.dev.

```sh
pnpm install
pnpm --filter tradebridge-desk build && pnpm --filter tradebridge-desk serve   # http://127.0.0.1:8080, calls the hosted partner sites
pnpm --filter tradebridge-desk cf:deploy                                       # tests, then deploys to Cloudflare
```

Open the site, open **Settings → AI model** in the assistant, and connect a provider. That can be an Anthropic key with `claude-haiku-4-5`, or Otari. The key stays in this browser.

`pnpm test` builds the site and runs these tests:

- the brief's rules;
- the Trade Dossier's rules (`tests/dossier.test.mjs`), fed the partners' real results from their own cores: wrong shapes refused, results for another brief not used, unknowns kept with their sources, RFQ edits applied only to the same draft;
- the agent network with the real runtime and a scripted model, including the coordinator's hand-offs to `trade_brief_agent` and `dossier_composer`;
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

`pnpm network:check` checks the network. `pnpm check:partner` checks that the logistics site accepts calls from the hosted origin. For the other partners, run `check_partner.mjs` from `skills/agentify-website/scripts` with the partner's network URL (`.../buyer_exchange`, `.../tradeready_network`) and `--origin <Desk origin>`.

## The agent network

`public/tradebridge_desk.hocon` builds the network `tradebridge_desk`, which has three agents:

- **`tradebridge_coordinator`** (front) talks to the visitor. It reads the brief and asks the partner networks: Logistics for delivery prices, Buyer Exchange for buyers and a draft RFQ, TradeReady for a document checklist, or all three when the visitor asks for everything (**Ask all partner sites**). It hands work on the brief to the trade brief agent.
- **`trade_brief_agent`** reads the brief and turns the visitor's words into fields. It works out dates such as "next Friday" from today's date in East Africa Time and turns bags into kg. It checks the result once with `validate_trade_brief`. A valid result fills in the form, and the brief shows **Filled in by the assistant**.
- **`dossier_composer`** reads the Trade Dossier once with `get_trade_dossier` and reports each part's state and the flags, unknowns first. It never settles an unknown itself.

The site actions are all local reads: `get_desk_profile`, `get_trade_brief`, `validate_trade_brief` and `get_trade_dossier`. `public/desk-core.js` holds the brief's rules. The page, the actions and the tests share it, so they cannot disagree. A brief with problems gets every issue back at once.

**Partners** are a list (`PARTNERS` in `desk-core.js`). Each partner is also listed in the .hocon's tools and `link_labels`, and in `allowed_peers` in `agent-manifest.json`. Adding a partner means one entry in each of those three places, plus a request line in `validateBrief`.

## Linked sites

- **Partner:** TradeBridge Logistics, network `https://tradebridge-logistics.tradebridge-logistics.workers.dev/tradebridge_logistics`. Its bridge accepts exactly two callers: this hosted site, and `http://127.0.0.1:8080` for local development.
- **Partner:** TradeBridge Buyer Exchange, network `https://tradebridge-buyers.tradebridge-logistics.workers.dev/buyer_exchange`, with the same two callers. It shares `search_buyers` and `draft_rfq`. Its buyers are fictional and the draft is never sent (see `apps/buyer/README.md`).
- **Partner:** TradeBridge TradeReady, network `https://tradebridge-tradeready.tradebridge-logistics.workers.dev/tradeready_network`, with the same two callers. It shares `assess_readiness` and `find_sources`. Its checklist is guidance only, and every line links to an official source or says it needs checking with the authority (see `apps/tradeready/README.md`).
  - To link a partner served on this machine instead, serve it with `--open-as localhost` (port 8082). Then put its URL in the .hocon, in `allowed_peers` and in `desk-core.js`.
  - The two sites need different host names. Cookies ignore the port, so on one host name the runtime's key cookie would reach the other site.
- **What a partner gets:** one line under 140 characters, built by the Desk from the brief. For example: `Estimate delivery: 500 kg green coffee, Kampala to Nairobi, leaving 2026-12-12, with moisture protection.` or `Find demo buyers: 500 kg green coffee delivered to Nairobi, leaving 2026-12-12. Draft an RFQ for the best match.` or `Readiness checklist: 500 kg green coffee, Kampala to Nairobi, Kenya, leaving 2026-12-12.`
  - The line holds no co-op name and no declared value. The page shows the same line, under **Only this would be sent**, before the visitor asks.
  - The coordinator is told never to send the value or the co-op's name. The runtime does not filter requests, so the visitor checks the line on the consent card.
- **The consent card** names the partner and shows the request before anything is sent. **Allow** sends it once and **Decline** sends nothing. **Always allow** skips the card for every partner on that host until the page is reloaded.
- **Where it runs:** the partner's agent network runs in this browser, on the visitor's AI key.
  - It can use only the reads that partner's bridge shares with this origin, such as Logistics' route catalogue and estimate. They run in a hidden frame on the partner's origin.
  - A call costs more than the card's token estimate, because the partner's agent makes its own model calls.
- **Writes:** none. The partner shares no writes, and nothing is booked or paid.
- **Partner results:** the chat gets only the partner's text answer. Once a partner's agent has run for this brief, the **Answers** step shows that partner's own card: Logistics' estimate, Buyer Exchange's matches and RFQ draft, or TradeReady's checklist.
  - The partner's own page (`?view=card`) renders the card in a frame, from the exact arguments its agent ran with, by its own rules. The Desk never works out or restates a price or a match.
  - The frame tells this page its height and the result it shows. This page accepts them only from the partner's origin and that frame, and keeps a result only after `dossier-core.js` checks its shape.
  - **Open the site** opens the partner's full page with the shipment filled in.
- **Consent modes** (Settings, "Contacting other sites"):
  - **Ask every time** (the default) shows the card for each partner call.
  - **Ask once per site** shows it once per partner until the page is reloaded.
  - **Autopilot** sends partner requests without a card, and writes each one in the chat and the inspector.
  - Every mode keeps the `allowed_peers` check. Website writes always ask, through the runtime's own confirmation, which no mode skips.
- **History:** the inspector keeps the last 20 questions in this browser (localStorage), with each answer and the partner's whole reply. **Clear history** forgets them. The brief is also kept in this browser only.
- **Show this exchange on <partner>:** a partner step links to the partner's page, with a record of the exchange in the address after `#`.
  - The record holds the request, the partner's steps and its answer, never the visitor's question.
  - Browsers never send that part of an address to a server, so the partner's page shows the record only in the visitor's browser. That page says it cannot verify the record.

## The Trade Dossier

The **Summary** step (the Trade Dossier) brings together, for the brief on the page:

- the checked brief, with the private value (it is never sent);
- each partner's result, as that partner's own card computed it: delivery options (**Illustrative**), buyer matches (**Demo: fictional buyers**) and the readiness checklist (**Guidance only**), each with its source site, version and time;
- the draft RFQ, which the visitor can edit and mark **Reviewed by you**. It is never sent; neither the Desk nor Buyer Exchange can send it;
- unknowns, risks and assumptions;
- which sites contributed, from the runtime's trace in this browser.

`public/dossier-core.js` composes it by fixed rules; no AI writes any of it.

- **Partner results.** Each partner's result is checked field by field and refused if anything is unexpected, such as a buyer not marked as a demo record, a source that is not https, or an unknown status.
- **Other briefs.** A result for another brief (city, coffee, kg or date) is shown as such and not used.
- **The flags:**
  - each partner's own assumptions and caveats, word for word;
  - TradeReady's unknown and to-check lines, with their official sources;
  - RFQ placeholders still to fill;
  - lines that need the visitor's answer, against the days until the lot leaves;
  - the private value compared with the USD 2,000 limit that TradeReady's certificate-of-origin line names, citing that line's sources.
- **What is missing.** A partner not yet asked shows as missing, never filled in.

**Export PDF** uses the browser's print dialog ("Save as PDF"). Only the dossier prints, with the demo notice and page numbers on every page (`src/index.css`). Partner results and RFQ edits stay in this browser (localStorage); **Clear results** forgets them.

## Currencies

Sellers and buyers here think in Uganda and Kenya shillings, so the Desk and TradeBridge Logistics show money in **USD, UGX or KES**. The visitor picks one; UGX is the default, and the choice is kept in this browser. The Desk passes it to the Logistics card it embeds (`&currency=`).

- **Prices stay in US dollars.** Logistics' synthetic tariff is in USD. A converted amount is marked ≈, with the USD figure under it.
- **Rates.** A note gives the rate, its central bank and its date, and says banks and forex bureaus set their own rates. The rates are in `packages/ui/src/lib/fx.ts`; no live rate service is called:
  - UGX: Bank of Uganda's official cross rate for 4 Dec 2026, USD 1 = UGX 4,285.48;
  - KES: Central Bank of Kenya's rate for 4 Dec 2026, USD 1 = KES 130.2.
- **The declared value** can be given in UGX, KES or USD, and keeps the currency the visitor used. For the Dossier's USD 2,000 check (TradeReady's certificate-of-origin line), the Desk converts it at that rate (`RATES` in `desk-core.js`; a test checks both tables agree) and says so in the flag. Within 5% of the limit, the flag says the rate on the day may change the answer.
- **The assistants' own answers** quote prices in US dollars, as the tariff gives them.
- **Updating the rates:** read both pages again, then change both tables and their date.

## Security on every site

All four sites share these protections:

- **A Content-Security-Policy on the page,** as a `<meta>` tag that `packages/ui/build/csp.mjs` adds at build time, so it holds on any host. Scripts come only from the site itself, and Trusted Types are required (the runtime's `agentify-website` policy). Frames are limited to the site and the partner origins in `allowed_peers`. `connect-src` allows any https host, because the visitor picks their own AI router.
- **https only.** A few lines of Worker code (`packages/ui/build/https-only.js`) redirect plain http to https. Every other request is the static file, with the `_headers` CORS and sandbox-worker policy as before.
- **CORS only on the public agent files,** never on the page.
- `tests/conformance.test.mjs` also checks these failures:
  - a partner network that breaks the schema is rejected before any model runs;
  - website action inputs with a wrong type or an extra field run nothing, and the model is told why;
  - an invalid CRUSE presentation is refused, and the plain answer still arrives.

## Differences from the plan, so far

- **Three steps instead of a navigation shell.** The plan suggests a React shell with navigation. The Desk is one guided path (coffee, answers, summary) with the assistant in a side panel, because its users are sellers, not developers.
- **The Dossier is composed by rules, not by an agent.** The plan's `dossier_composer` combines the results. Here the page composes the Dossier by fixed rules, so no model can drop an unknown or soften a risk. `dossier_composer` reads it and reports on it.
- **Partner results come from the partners' own cards.** The runtime keeps only the first 240 characters of a partner's result. So the Desk takes each result from that partner's own card frame, which computes it from the exact arguments its agent ran with.
- **The checklist in the Dossier has no answers.** The visitor answers TradeReady's questions on TradeReady's own page, and those answers stay on that site.
- **PDF through the browser's print dialog,** as the plan allows ("a normal React button may own the local PDF export").
