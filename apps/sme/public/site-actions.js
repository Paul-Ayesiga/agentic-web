// Registers this website's operations with the agent runtime (templates/site-actions.js).
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
// The rules live in sme-core.js, which the React page imports by the same URL.
import { ORDER_IDS, getBusinessProfile, getOrder, listOrders } from "./sme-core.js";

/** The event the React page listens to, so it shows what the action really returned. */
export const RESULT_EVENT = "tradebridge:action-result";

/**
 * Describes the site's operations as actions the agents can call. All three only read: they change nothing on the
 * page and nothing anywhere else. This site shares none of them with other sites, so it has no bridge.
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
   * The three read actions.
   *
   * :return: The action definitions.
   */
  static definitions() {
    return [
      {
        name: "get_business_profile",
        description: "Read what this site is (a fictional coffee co-operative), what it can and cannot do, its partner site and its link, and today's date in East Africa Time. Changes nothing. Call it before saying what the site offers or cannot do, and before working out a date given in words, such as 'next Monday'.",
        effect: "read",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        execute: SiteActions.publishing("get_business_profile", () => getBusinessProfile()),
      },
      {
        name: "list_orders",
        description: "Read every buyer order: number, buyer, destination, commodity, bags and kg, the day it must leave, handling, value and status. Changes nothing. Call it before naming or comparing orders.",
        effect: "read",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        execute: SiteActions.publishing("list_orders", () => listOrders()),
      },
      {
        name: "get_order",
        description: "Read one order by its number, with partnerRequest (the exact request to send TradeBridge Logistics for its delivery prices) and estimateLink (the partner's page with this shipment filled in). Changes nothing. Returns ok false with a reason for an unknown order number.",
        effect: "read",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          required: ["orderId"],
          properties: {
            orderId: { type: "string", minLength: 1, maxLength: 20, description: `Order number, such as ${ORDER_IDS[0]}. Orders: ${ORDER_IDS.join(", ")}.` },
          },
        },
        execute: SiteActions.publishing("get_order", (args) => getOrder(args)),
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
