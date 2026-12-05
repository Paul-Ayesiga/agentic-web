// A Vite build plugin that puts the page's Content-Security-Policy in index.html, as a <meta> tag, so the same policy
// holds on any static host and on the local server. Development (vite serve) is left alone: it injects inline scripts.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * The policy for one site. Partner origins come from its agent-manifest.json allowed_peers, the list the runtime
 * itself enforces. connect-src stays open to https because the visitor picks their own AI router in Settings
 * (and http on this machine, for a local router); everything else is this site and its partners only.
 */
export function pagePolicy(root) {
  const { allowed_peers: peers = [] } = JSON.parse(readFileSync(resolve(root, "public/agent-manifest.json"), "utf8"));
  return [
    "default-src 'self'",
    "script-src 'self'",
    // The runtime and the UI kit set inline styles; scripts stay locked down.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self' https: http://localhost:* http://127.0.0.1:*",
    `frame-src ${["'self'", ...peers].join(" ")}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    // The runtime creates one Trusted Types policy, agentify-website (bundle_and_hosting.md).
    "require-trusted-types-for 'script'",
    "trusted-types agentify-website",
  ].join("; ");
}

/** :param root: The site's folder, holding public/agent-manifest.json. */
export function contentSecurityPolicy(root) {
  return {
    name: "tradebridge-csp",
    apply: "build",
    transformIndexHtml: (html) => html.replace("<head>", `<head>\n    <meta http-equiv="Content-Security-Policy" content="${pagePolicy(root)}" />`),
  };
}
