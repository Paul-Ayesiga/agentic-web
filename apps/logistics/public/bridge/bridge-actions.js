// The actions this site shares with other agent sites, through its action bridge
// (templates/bridge/bridge-actions.js, references/linking.md "Share reads").
// The build names this file in bridge/agent-manifest.json. The bridge loads it in a hidden
// frame on this site's origin, which has no page. Only names in the manifest's
// "actions.agentTools" reach a partner's agents.
// Both shared reads run logistics-core.js on fixed synthetic data: they hold no visitor
// state and no personal data. get_logistics_profile is not shared.
import { definitions } from "../site-actions.js";

/**
 * Shares the route catalogue and the quote estimate with the listed partner sites.
 */
class BridgeActions {
  /**
   * The sites allowed to call these reads, as exact origins with the port. Never "*".
   * http://127.0.0.1:8080 is TradeBridge SME in local development, https://tradebridge-sme.tradebridge-logistics.workers.dev the hosted SME site.
   */
  static CALLERS = [
    "http://127.0.0.1:8080",
    "https://tradebridge-sme.tradebridge-logistics.workers.dev",
  ];

  /** The page actions shared here, by name. */
  static SHARED = ["get_route_catalog", "estimate_route_quote"];

  /**
   * Register the shared reads.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    for (const definition of definitions()) {
      if (BridgeActions.SHARED.includes(definition.name)) {
        actions.register({ ...definition, availability: "bridge", callerOrigins: BridgeActions.CALLERS });
      }
    }
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
