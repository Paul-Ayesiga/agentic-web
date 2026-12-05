# TradeBridge TradeReady

A partner site of TradeBridge. It turns a coffee shipment from Kampala, Uganda to Nairobi or Mombasa, Kenya into a checklist of the documents and checks to prepare. Every line links to the official page it rests on. Where no official page settles something, the line says **Needs verification with the relevant authority**. The checklist is **guidance only**: it is not legal advice, not a complete list of requirements, and not a customs clearance guarantee.

## Run it

Live: https://tradebridge-tradeready.tradebridge-logistics.workers.dev

```sh
pnpm install
pnpm --filter tradebridge-tradeready build && pnpm --filter tradebridge-tradeready serve   # http://tradeready.localhost:8084
pnpm --filter tradebridge-tradeready cf:deploy                                            # tests, then deploys to Cloudflare
```

The server listens on 127.0.0.1:8084. Open it as `tradeready.localhost` so it does not share a host name, and so cookies, with the Desk on 127.0.0.1:8080. Chrome resolves `*.localhost` to this machine.

The page works without AI. Fill in the shipment, then answer the yes/no questions on each line. To use the assistant, open **Settings → AI model** and connect a provider. The key stays in this browser.

`pnpm test` builds the site and runs these tests:

- the catalogue and the rules:
  - every source is an https page on an official Ugandan, Kenyan or EAC host;
  - every line cites a known source, and a line without one stays "check with the authority";
  - only the visitor's answer marks a line prepared, and every wrong input is refused;
  - the visitor's answers never go in a link;
- the agent network with the real runtime and a scripted model, including the hand-off from `readiness_assessor` to `source_research_agent`;
- the published artifacts.

`pnpm network:check` checks the network. `pnpm check:partner` checks that the local site accepts calls from the local Desk.

## The source catalogue

`public/tradeready-core.js` holds the catalogue (`SOURCES`) and the checklist (`ITEMS`). The page, the actions and the tests share it.

- **What is in it.** Fourteen official pages, from:
  - the Uganda Trade Portal (Ministry of Trade), describing MAAIF Coffee Department and URA procedures;
  - the Uganda Revenue Authority (URA);
  - KEPHIS, the Kenya Plant Health Inspectorate Service;
  - the Kenya Export Promotion and Branding Agency, on the Coffee Board of Kenya;
  - the Kenya Revenue Authority (KRA);
  - the East African Community.
- **How it was checked.** Each page was fetched and read on 2026-12-05 (`CHECKED_AT`). Each entry paraphrases only what its page says, with any date the page itself shows.
- **Statuses.** Each line takes one of the plan's `ReadinessItem` statuses:
  - **user_input_needed**: the visitor has not said it is ready;
  - **prepared**: the visitor said it is ready (this site checks no documents);
  - **source_check_needed**: no official source settles it;
  - **unknown**: official sources conflict.
  - **not_applicable** exists in the schema, but no line uses it yet.
  - No line is ever marked as required by law.
- **Open questions found during research:**
  - URA's Import & Export Facilitation page lists coffee among unprocessed agricultural products whose export is banned. It gives no date and does not say what counts as unprocessed. The Trade Portal's October 2025 procedure describes how coffee is exported. The checklist's first line is therefore **Unknown: check first**.
  - No official Kenya Bureau of Standards page could be loaded, so the KEBS line has no source.
  - No official page found says what licence a coffee importer needs in Kenya. The Coffee Board of Kenya now licenses coffee buyers and exporters.
  - The Uganda Export Promotion Board's website did not load. Its licence line rests on URA's export procedure page.
  - No official page gives a separate procedure for roasted coffee. Roasted-coffee lines say so.
- **Updating it.** Read each page again, change what it says, and move `CHECKED_AT` to that date. Keep every entry to what its page says.

The value question (USD 2,000 or less) decides which certificate of origin the line describes: simplified at the border, or an EAC certificate from URA. Only the visitor's yes or no is used. The value itself is never asked for and never sent.

## Selling abroad (demo examples)

For a buyer abroad (`sellingTo`: germany, italy, japan, uae, usa or canada), the checklist adds lines for transit through Kenya and for the buyer's country, such as the EU deforestation rules, Japan's food import notification, the FDA prior notice or a Safe Food for Canadians licence. **These lines are demo examples.** They were written for the demonstration from general trade knowledge, not from the official catalogue above. Each one is marked `demo: true`, carries the label "Demo example", has no source and is always "Ask the authority". The four Kenya-import lines are set aside as not needed, which is a demo assumption that the coffee only passes through Kenya. The Desk passes `sellingTo` when the seller drafts a message to a buyer abroad.

## The agent network

`public/tradeready_network.hocon` builds the network `tradeready_network`, which has two agents:

- **`readiness_assessor`** (front) builds the checklist with `assess_readiness`. It puts the unknown and to-check lines first, and passes only answers the visitor gave.
- **`source_research_agent`** looks up the sources for one line with `find_sources`, and names nothing that is not in the catalogue.

All three site actions are local reads: `get_tradeready_profile`, `assess_readiness` and `find_sources`. There are no writes.

## As a partner

The TradeBridge Desk calls this network after the visitor agrees on its consent card. It sends one line, for example `Readiness checklist: 500 kg green coffee, Kampala to Nairobi, Kenya, leaving 2026-12-12.` That line holds no name, no value and no answers.

- `public/bridge/bridge-actions.js` shares `assess_readiness` and `find_sources` with exactly two callers: `https://tradebridge-desk.tradebridge-logistics.workers.dev` and `http://127.0.0.1:8080`.
- The network runs in the visitor's browser on the visitor's AI key. The shared reads run in a hidden frame on this site's origin.
- `?view=card` renders a compact, read-only checklist for the Desk to show in a frame. The frame tells only the page that embeds it (the referrer's origin) its height and the result it shows, for that page's Trade Dossier. That result is this site's own action result for the link's arguments: demo or catalogue data, never visitor state. The visitor's answers are not in it: the visitor answers the questions on this site's own page.
- This site calls no other site (`allowed_peers` is empty).
