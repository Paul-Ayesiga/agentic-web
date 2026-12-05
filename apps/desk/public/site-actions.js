// Registers this website's operations with the agent runtime (templates/site-actions.js).
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
// The rules live in desk-core.js, which the React page imports by the same URL.
import { COMMODITIES, DESTINATIONS, HANDLING, MAX_KG, RATES, getDeskProfile, getTradeBrief, validateBrief } from "./desk-core.js";
import { composeDossier } from "./dossier-core.js";

/** The event the React page listens to, so it shows what the action really returned. */
export const RESULT_EVENT = "tradebridge:action-result";

/**
 * Describes the Desk's operations as actions the agents can call. All four only read: they change nothing anywhere.
 * The page shows a checked brief in its form when validate_trade_brief returns one, as the visitor's own edit would.
 * This site shares none of them with other sites.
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
   * The four read actions.
   *
   * :return: The action definitions.
   */
  static definitions() {
    return [
      {
        name: "get_desk_profile",
        description: "Read what TradeBridge Desk is, the fictional co-operative it works for, what it can and cannot do, its partner sites and their links, the corridor it covers, and today's date in East Africa Time. Changes nothing. Call it before saying what the Desk offers or cannot do.",
        effect: "read",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        execute: SiteActions.publishing("get_desk_profile", () => getDeskProfile()),
      },
      {
        name: "get_trade_brief",
        description: "Read the trade brief on the page now, as the visitor left it, and today's date. When ready is true it holds partnerRequests (the exact request to send each partner) and estimateLink; when false, issues says what is missing or wrong. Changes nothing.",
        effect: "read",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        execute: SiteActions.publishing("get_trade_brief", () => getTradeBrief()),
      },
      {
        name: "validate_trade_brief",
        description: "Check a whole trade brief. On ok true the page shows it in the brief form, and the result holds partnerRequests and estimateLink. On ok false, issues lists every missing or wrong field; nothing changes. Send every field, keeping the current brief's values for anything the visitor did not change.",
        effect: "read",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          required: ["destination", "commodity", "quantityKg", "shipDate"],
          properties: {
            destination: { type: "string", enum: DESTINATIONS.map((d) => d.id), description: `Where it goes from Kampala: ${DESTINATIONS.map((d) => `${d.id} (${d.city})`).join(", ")}.` },
            commodity: { type: "string", enum: COMMODITIES.map((c) => c.id) },
            quantityKg: { type: "number", minimum: 0, maximum: MAX_KG, description: "Kilograms. One bag is 60 kg." },
            shipDate: { type: "string", description: "The day it leaves, YYYY-MM-DD, East Africa Time." },
            handling: { type: "array", items: { type: "string", enum: HANDLING.map((h) => h.id) }, description: "Extra care, if any." },
            declaredValueMinor: { type: "integer", minimum: 0, description: "The goods' value in the smallest unit of declaredValueCurrency: whole shillings for UGX, cents for USD and KES. Leave it out unless the visitor gave it or the current brief has it. Private: it stays on the Desk." },
            declaredValueCurrency: { type: "string", enum: Object.keys(RATES), description: "The value's currency, as the visitor gave it: UGX (Uganda shillings), KES (Kenya shillings) or USD." },
          },
        },
        execute: SiteActions.publishing("validate_trade_brief", (args) => validateBrief(args)),
      },
      {
        name: "get_trade_dossier",
        description: "Read the Trade Dossier for the brief on the page: the checked brief; each partner's result for it as that partner's own page computed it (state ready, not_asked or other_brief); the draft RFQ and whether the visitor reviewed it; and flags (unknown, risk, missing, assumption), each with where it came from and any official sources. Composed by fixed rules in this browser. Changes nothing.",
        effect: "read",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        execute: SiteActions.publishing("get_trade_dossier", () => composeDossier()),
      },
    ];
  }

  /**
   * Wrap an action so the page sees its exact result.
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
export const definitions = SiteActions.definitions;
