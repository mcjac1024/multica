const OFFICIAL_MARKETING_HOSTS = new Set(["multica.ai", "www.multica.ai"]);

export function isOfficialMarketingHost(hostname: string): boolean {
  return OFFICIAL_MARKETING_HOSTS.has(hostname.trim().toLowerCase().replace(/\.$/, ""));
}

// Self-hosted deployments that want `/` to stay on the public landing page
// even for logged-in visitors list their hosts in MULTICA_MARKETING_HOSTS
// (comma-separated). Read at call time so the Next.js proxy sees the runtime
// value, not a build-time snapshot. The AI-visit log stays official-only.
export function isLandingOnlyHost(hostname: string): boolean {
  if (isOfficialMarketingHost(hostname)) return true;
  // NEXT_PUBLIC_ alias so the browser bundle sees the value too; the plain
  // name serves the server proxy, where non-public env stays available.
  const extra =
    process.env.NEXT_PUBLIC_MULTICA_MARKETING_HOSTS ?? process.env.MULTICA_MARKETING_HOSTS;
  if (!extra) return false;
  // `next start` binds 0.0.0.0 and Next.js builds the proxy request URL from
  // that bind address, so every hostname arrives here as "0.0.0.0" regardless
  // of the Host header. A configured list means this deployment IS the
  // landing host; treat the bind-address wildcard as a match.
  if (hostname === "0.0.0.0" || hostname === "::") return true;
  const normalized = hostname.trim().toLowerCase().replace(/\.$/, "");
  return extra
    .split(",")
    .some((host) => host.trim().toLowerCase().replace(/\.$/, "") === normalized);
}
