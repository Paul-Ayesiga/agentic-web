// The business rules live in public/logistics-core.js, served unchanged at a stable URL.
// The page loads that same URL, as site-actions.js and the bridge do, so the form, the
// agent's actions and partner sites all run one copy of the rules.
type Core = typeof import("../../public/logistics-core.js")

export const siteBase = new URL("./", document.baseURI).href

export const core: Core = await import(/* @vite-ignore */ new URL("logistics-core.js", siteBase).href)

/** The event public/site-actions.js dispatches after each action runs. */
export const RESULT_EVENT = "tradebridge:action-result"
