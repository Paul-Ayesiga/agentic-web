// Registers this website's operations with the agent runtime (templates/site-actions.js).
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
// The rules live in buyer-core.js, which the React page imports by the same URL.
import {
  COMMODITIES,
  HANDLING,
  MARKETS,
  MAX_KG,
  draftRfq,
  getBuyerExchangeProfile,
  searchBuyers,
} from "./buyer-core.js";

/** The event the React page listens to, so it renders what the action really returned. */
export const RESULT_EVENT = "tradebridge:action-result";

const MARKET_NAMES = MARKETS.map((m) => `${m.city}, ${m.country}`).join("; ");

/**
 * Describes the site's operations as actions the agents can call. All three only read: drafting an RFQ returns
 * text and sends nothing.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    for (const definition of SiteActions.definitions()) {
      actions.register(definition);
    }
  }

  /**
   * The three read actions. The bridge shares the last two under the same names and inputs.
   *
   * :return: The action definitions.
   */
  static definitions() {
    const lot = {
      destination: { type: "string", minLength: 1, maxLength: 80, description: `City the coffee is delivered to, as the visitor said it. Demo markets: ${MARKET_NAMES}.` },
      commodity: { type: "string", enum: COMMODITIES.map((c) => c.id), description: "Commodity id from website_get_buyer_exchange_profile." },
      quantityKg: { type: "number", description: `Quantity in kilograms, above 0 and at most ${MAX_KG}. Bags are 60 kg.` },
    };
    return [
      {
        name: "get_buyer_exchange_profile",
        description: "Read what this prototype buyer directory is, what it can and cannot do, its markets and commodities, and today's date in East Africa Time with the latest ship date it accepts. Changes nothing. Call it before saying what the site offers or cannot do, and before working out a date the visitor gave in words.",
        effect: "read",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        execute: SiteActions.publishing("get_buyer_exchange_profile", () => getBuyerExchangeProfile()),
      },
      {
        name: "search_buyers",
        description: "Find the fictional sample buyers that match one coffee lot, strongest fit first, each with the reasons it matched, its usual lot size and where the record comes from, plus the buyers in that city that did not match and why. Changes nothing and contacts no one. Returns ok false with a reason and field for an unknown city or commodity, or a quantity that is not above 0 or over the limit.",
        effect: "read",
        inputSchema: { type: "object", additionalProperties: false, required: ["destination", "commodity", "quantityKg"], properties: lot },
        execute: SiteActions.publishing("search_buyers", (args) => searchBuyers(args)),
      },
      {
        name: "draft_rfq",
        description: "Draft a request for quotation (RFQ) to one sample buyer from search_buyers, for the visitor to review. It is never sent: this site cannot send anything. The sender's name and contact details stay placeholders. Changes nothing. Returns ok false with a reason and field for an unknown buyer, a buyer that does not match the lot, or a date outside the allowed window.",
        effect: "read",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          required: ["buyerId", "destination", "commodity", "quantityKg", "shipDate"],
          properties: {
            buyerId: { type: "string", minLength: 1, maxLength: 40, description: "The buyerId of a match from search_buyers." },
            ...lot,
            shipDate: { type: "string", format: "date", description: "Date the coffee is ready to leave Kampala, YYYY-MM-DD, from today up to 90 days ahead." },
            handling: {
              type: "array",
              maxItems: HANDLING.length,
              items: { type: "string", enum: HANDLING.map((h) => h.id) },
              description: "Handling option ids the visitor asked for. Leave out when none.",
            },
          },
        },
        execute: SiteActions.publishing("draft_rfq", (args) => draftRfq(args)),
      },
    ];
  }

  /**
   * Wrap an action so the page sees its exact result. The page renders that result, never text the model wrote,
   * so a match list or draft always matches the site's own rules.
   *
   * :param name: The action name.
   * :param run: The function that computes the result.
   * :return: The execute function.
   */
  static publishing(name, run) {
    return (args) => {
      const result = run(args);
      // Node tests have no window, so they skip this.
      globalThis.dispatchEvent?.(new CustomEvent(RESULT_EVENT, { detail: { action: name, arguments: args, result } }));
      return result;
    };
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
// The bridge shares some of these under the same names and inputs (bridge/bridge-actions.js).
export const definitions = SiteActions.definitions;
