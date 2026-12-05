# TradeBridge Buyer Exchange

A partner site of TradeBridge. It matches a coffee lot to **fictional sample buyers**, in Kenya and abroad, who take coffee in Nairobi or Mombasa, and drafts a request for quotation (RFQ) for one of them, for the seller to review. Every buyer is demonstration data marked **DEMO DATA — NOT REAL BUYERS**: none is a real business, none has contact details, and a match is not a sign that a buyer wants the coffee. The site never sends an RFQ or any other message.

## Run it

Live: https://tradebridge-buyers.tradebridge-logistics.workers.dev

```sh
pnpm install
pnpm --filter tradebridge-buyers build && pnpm --filter tradebridge-buyers serve   # http://[::1]:8083
pnpm --filter tradebridge-buyers cf:deploy                                        # tests, then deploys to Cloudflare
```

The page works without AI: fill in the five questions (where, what, how much, when, extra care) to see the matches, then draft an RFQ for a match. To use the assistant, open **Settings → AI model** and connect a provider. The key stays in this browser.

`pnpm test` builds the site and runs these tests:

- the matching and drafting rules, every refusal, and that no buyer record has a contact field;
- the agent network with the real runtime and a scripted model, including the hand-off from `buyer_matcher` to `rfq_preparer`;
- the published artifacts.

`pnpm network:check` checks the network. `pnpm check:partner` checks that the local site accepts calls from the local Desk.

## How matching works

`public/buyer-core.js` holds the catalogue and the rules. The page, the actions and the tests share it.

- Fourteen buyers with invented names: eight in Kenya and six abroad (Germany, Italy, Japan, the United Arab Emirates, the United States and Canada). Each has the city where it takes the coffee, where it is based, the kinds of coffee it buys and a usual lot size. A web search on 2026-12-05 found no business under any of the six foreign names. Buyers abroad ship the coffee on themselves; the papers for that are not on TradeReady's list. Each record carries its provenance: `recordType: "demo_fixture"`, `contactability: "not_contactable"`, and the catalogue version `demo-buyers-2026-12-v2`.
- A buyer matches when it receives in the lot's city and buys that kind of coffee. A lot inside its usual range is a **strong fit**, and one outside it a **partial fit**, with the reason. Buyers in the same city that buy the other kind are listed as not matching, with why.
- The rules are fixed and shown on the page. There is no AI ranking and no scoring.

An RFQ draft states the lot's facts and leaves the sender as placeholders: `[Your business name]`, `[Your name]` and `[Your contact details]`. It is refused for a buyer that does not match the lot. Its status is always `draft_not_sent`.

## The agent network

`public/buyer_exchange.hocon` builds the network `buyer_exchange`, which has two agents:

- **`buyer_matcher`** (front) searches with `search_buyers`, gives the matches and their reasons, and asks `rfq_preparer` for a draft.
- **`rfq_preparer`** calls `draft_rfq` once and returns the subject, body and review notes word for word. It never fills in the placeholders.

All three site actions are local reads: `get_buyer_exchange_profile`, `search_buyers` and `draft_rfq`. There are no writes.

## As a partner

The TradeBridge Desk calls this network after the visitor agrees on its consent card. The Desk sends one line, for example `Find demo buyers: 500 kg green coffee delivered to Nairobi, leaving 2026-12-12. Draft an RFQ for the best match.` It holds no seller name and no value.

- `public/bridge/bridge-actions.js` shares `search_buyers` and `draft_rfq` with exactly two callers: `https://tradebridge-desk.tradebridge-logistics.workers.dev` and `http://127.0.0.1:8080`.
- The network runs in the visitor's browser on the visitor's AI key. The shared reads run in a hidden frame on this site's origin.
- `?view=card` renders the matches and the draft for the Desk to show in a frame, from the exact arguments its agent ran with. The frame tells only the page that embeds it (the referrer's origin) its height and the result it shows, for that page's Trade Dossier. That result is this site's own action result for the link's arguments: demo or catalogue data, never visitor state.
- This site calls no other site (`allowed_peers` is empty).
