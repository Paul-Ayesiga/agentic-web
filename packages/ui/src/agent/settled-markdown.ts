/**
 * The part of a streaming answer that is safe to format now. A line still arriving can be half of a table row or of
 * `**bold**`; held back or trimmed, so the visitor never sees raw markdown that turns into formatting a moment later.
 */
export function settledMarkdown(text: string) {
  const lines = text.split("\n")
  let partial = lines.pop() ?? ""
  // A table's header row is only a table once its |---| line arrives.
  if (lines.at(-1)?.includes("|") && !lines.at(-2)?.includes("|")) {
    lines.pop()
    partial = ""
  }
  if (partial.includes("|") || /^\s*(```|#|[-*]\s*$|\d+[.)]?\s*$)/.test(partial)) partial = ""
  for (const marker of ["**", "`"]) {
    if (partial.split(marker).length % 2 === 0) partial = partial.slice(0, partial.lastIndexOf(marker))
  }
  // A single * left over is the start of either *em* or a **.
  partial = partial.replace(/\*$/, "")
  return [...lines, partial].join("\n")
}
