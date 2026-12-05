// The business rules and the co-op's fictional orders live in public/sme-core.js, served unchanged at a stable URL.
// The page loads that same URL, as site-actions.js does, so the page and the agent's actions run one copy.
type Core = typeof import("../../public/sme-core.js")

export const siteBase = new URL("./", document.baseURI).href

export const core: Core = await import(/* @vite-ignore */ new URL("sme-core.js", siteBase).href)

/** The event public/site-actions.js dispatches after each action runs. */
export const RESULT_EVENT = "tradebridge:action-result"
