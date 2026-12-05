// The business rules and the trade brief live in public/desk-core.js, served unchanged at a stable URL.
// The page loads that same URL, as site-actions.js does, so the page and the agent's actions run one copy.
type Core = typeof import("../../public/desk-core.js")

export const siteBase = new URL("./", document.baseURI).href

export const core: Core = await import(/* @vite-ignore */ new URL("desk-core.js", siteBase).href)

/** The event public/site-actions.js dispatches after each action runs. */
export const RESULT_EVENT = "tradebridge:action-result"
