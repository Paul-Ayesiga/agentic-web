// The actions this site shares with other agent sites, through its action bridge
// (templates/bridge/bridge-actions.js, references/linking.md "Share reads").
// This site shares none: its orders are the co-op's own business, so a partner that calls
// this network answers only from its instructions. The bridge page must still exist,
// because a calling site loads it before it runs this network.

/**
 * Shares nothing with other agent sites.
 */
class BridgeActions {
  /**
   * Register no actions.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    void actions;
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
