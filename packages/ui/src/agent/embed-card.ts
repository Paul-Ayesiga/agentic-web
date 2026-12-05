import { useEffect, type RefObject } from "react"

/** The card's height, so the embedding page can size its frame. */
export const CARD_HEIGHT = "tradebridge:card-height"
/** The card's result exactly as this site's own action returned it, for the embedding page's Trade Dossier. */
export const CARD_RESULT = "tradebridge:card-result"

/**
 * For a ?view=card page embedded in a partner page: tell that page, and only that page, the card's height and the
 * result the card shows. The receiver is the embedding page's origin, from the referrer; with no referrer, or when
 * not framed, nothing is sent. The result is this site's own action result for the arguments in the link: public
 * demo or catalogue data, never visitor state.
 */
export function useEmbedCard(root: RefObject<HTMLElement | null>, result: unknown) {
  useEffect(() => {
    const parentOrigin = document.referrer ? new URL(document.referrer).origin : null
    const element = root.current
    if (!element || !parentOrigin || window.parent === window) return
    const post = () => window.parent.postMessage({ type: CARD_HEIGHT, height: Math.ceil(element.getBoundingClientRect().height) }, parentOrigin)
    const observer = new ResizeObserver(post)
    observer.observe(element)
    post()
    window.parent.postMessage({ type: CARD_RESULT, result }, parentOrigin)
    return () => observer.disconnect()
  }, [root, result])
}
