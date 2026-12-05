// Registers this website's operations with the agent runtime (templates/site-actions.js).
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
// The rules live in tradeready-core.js, which the React page imports by the same URL.
import {
  ANSWERS,
  COMMODITIES,
  ITEMS,
  MARKETS,
  MAX_DAYS_AHEAD,
  MAX_KG,
  QUESTIONS,
  SELL_TO,
  assessReadiness,
  findSources,
  getTradeReadyProfile,
} from "./tradeready-core.js";

/** The event the React page listens to, so it renders what the action really returned. */
export const RESULT_EVENT = "tradebridge:action-result";

const MARKET_NAMES = MARKETS.map((m) => `${m.city}, ${m.country}`).join("; ");

/**
 * Describes the site's operations as actions the agents can call. All three only read: the checklist is worked out
 * from a fixed catalogue of official sources and the visitor's own answers.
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
    const answers = Object.fromEntries(QUESTIONS.map((q) => [q.id, { type: "string", enum: ANSWERS, description: q.text }]));
    return [
      {
        name: "get_tradeready_profile",
        description: "Read what this prototype readiness checklist covers, what it cannot do, its disclaimer, the questions the visitor may answer, and today's date in East Africa Time. Changes nothing. Call it before saying what the site offers or cannot do, and before working out a date the visitor gave in words.",
        effect: "read",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        execute: SiteActions.publishing("get_tradeready_profile", () => getTradeReadyProfile()),
      },
      {
        name: "assess_readiness",
        description: "Build the document readiness checklist for one coffee lot going from Kampala to Kenya. Each line has a status (user_input_needed, source_check_needed, prepared, not_applicable or unknown), who acts, the next step and the official sources it rests on, with the date they were read. Only the visitor's own answers mark a line prepared. Changes nothing and contacts no one. Returns ok false with a reason and field for an unknown city or commodity, a bad quantity, date or answer.",
        effect: "read",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          required: ["destination", "commodity", "quantityKg"],
          properties: {
            destination: { type: "string", minLength: 1, maxLength: 80, description: `City in Kenya the coffee goes to. Covered: ${MARKET_NAMES}.` },
            sellingTo: { type: "string", enum: SELL_TO.map((t) => t.id), description: "Where the buyer is. kenya (the default) for a buyer in Kenya; any other adds clearly labelled demo example lines for transit through Kenya and the buyer's country. Leave out unless the visitor named a buyer abroad." },
            commodity: { type: "string", enum: COMMODITIES.map((c) => c.id), description: "Commodity id." },
            quantityKg: { type: "number", description: `Quantity in kilograms, above 0 and at most ${MAX_KG}. Bags are 60 kg.` },
            shipDate: { type: "string", format: "date", description: `Date the coffee leaves Kampala, YYYY-MM-DD, from today up to ${MAX_DAYS_AHEAD} days ahead. Optional.` },
            answers: {
              type: "object",
              additionalProperties: false,
              properties: answers,
              description: "Only answers the visitor gave in this conversation: yes, no or not_sure per question id. Leave out any they did not answer.",
            },
          },
        },
        execute: SiteActions.publishing("assess_readiness", (args) => assessReadiness(args)),
      },
      {
        name: "find_sources",
        description: "Read the official sources behind one checklist line, or the whole catalogue: agency, page title, URL, what the page says and the date this site read it, plus the lines no official source settles. Changes nothing.",
        effect: "read",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          properties: {
            itemId: { type: "string", enum: ITEMS.map((i) => i.id), description: "A checklist line id. Leave out for the whole catalogue." },
          },
        },
        execute: SiteActions.publishing("find_sources", (args) => findSources(args)),
      },
    ];
  }

  /**
   * Wrap an action so the page sees its exact result. The page renders that result, never text the model wrote,
   * so the checklist always matches the site's own rules and sources.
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
