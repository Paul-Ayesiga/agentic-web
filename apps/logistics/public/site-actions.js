// Registers this website's operations with the agent runtime (templates/site-actions.js).
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
// The rules live in logistics-core.js, which the React page imports by the same URL.
import {
  COMMODITIES,
  DESTINATION_CITIES,
  HANDLING,
  MAX_WEIGHT_KG,
  ORIGIN_CITIES,
  estimateRouteQuote,
  getLogisticsProfile,
  getRouteCatalog,
} from "./logistics-core.js";

/** The event the React page listens to, so it renders what the action really returned. */
export const RESULT_EVENT = "tradebridge:action-result";

/**
 * Describes the site's operations as actions the agents can call. All three only read:
 * they change nothing on the page and nothing anywhere else.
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
    return [
      {
        name: "get_logistics_profile",
        description: "Read what this prototype logistics site is, what it can and cannot do, the commodities and handling options it estimates for, and today's date in East Africa Time with the latest day a shipment can leave. Changes nothing. Call it before saying what the site offers or cannot do, and before working out a date the visitor gave in words, such as 'next Monday'.",
        effect: "read",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        execute: SiteActions.publishing("get_logistics_profile", () => getLogisticsProfile()),
      },
      {
        name: "get_route_catalog",
        description: "Read the demonstration routes and, for each, its services with mode, border or airport, transit days and weight limits. Changes nothing. Call it before naming routes or services.",
        effect: "read",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        execute: SiteActions.publishing("get_route_catalog", () => getRouteCatalog()),
      },
      {
        name: "estimate_route_quote",
        description: "Estimate illustrative costs and transit times for one shipment from the synthetic demo tariff, for every service that can carry it. Changes nothing and books nothing. Returns ok false with a reason and field for an unknown route, commodity or handling option, a weight that is not above 0 or over the limit, or a date outside the allowed window.",
        effect: "read",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          required: ["origin", "destination", "commodity", "weightKg", "shipDate"],
          properties: {
            origin: { type: "string", minLength: 1, maxLength: 80, description: `Origin city as the visitor said it. Demo origins: ${ORIGIN_CITIES.join("; ")}.` },
            destination: { type: "string", minLength: 1, maxLength: 80, description: `Destination city as the visitor said it. Demo destinations: ${DESTINATION_CITIES.join("; ")}.` },
            commodity: { type: "string", enum: COMMODITIES.map((c) => c.id), description: "Commodity id from website_get_logistics_profile." },
            weightKg: { type: "number", description: `Cargo weight in kilograms, above 0 and at most ${MAX_WEIGHT_KG}.` },
            shipDate: { type: "string", format: "date", description: "Requested shipping date, YYYY-MM-DD, from today up to 90 days ahead." },
            handling: {
              type: "array",
              maxItems: HANDLING.length,
              items: { type: "string", enum: HANDLING.map((h) => h.id) },
              description: "Handling option ids the visitor asked for. Leave out when none.",
            },
          },
        },
        execute: SiteActions.publishing("estimate_route_quote", (args) => estimateRouteQuote(args)),
      },
    ];
  }

  /**
   * Wrap an action so the page sees its exact result. The page renders that result, never
   * figures the model wrote, so a quote card always matches the site's own calculation.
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
