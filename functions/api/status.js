const DEFAULT_SERVICES = [
  { name: "Site principal", key: "STATUS_WEBSITE_URL", fallback: "https://buglive.pages.dev" },
  { name: "API principal", key: "STATUS_API_URL", fallback: "https://buglive.pages.dev/api/health" },
  { name: "BUGFLIX", key: "STATUS_BUGFLIX_URL" },
  { name: "BUG ROOMS", key: "STATUS_ROOMS_URL" },
  { name: "Supabase", key: "STATUS_SUPABASE_HEALTH_URL" }
];
async function probe(name, url) {
  if (!url) return { name, status: "unknown", latencyMs: null };
  const start = Date.now();
  try {
    const response = await fetch(url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(8000), headers: { "User-Agent": "BUG-LIVES-Status-Monitor/1.0" } });
    const latencyMs = Date.now() - start;
    return { name, status: response.ok ? "operational" : response.status >= 500 ? "offline" : "degraded", latencyMs, httpStatus: response.status };
  } catch {
    return { name, status: "offline", latencyMs: Date.now() - start };
  }
}
export async function onRequestGet({ env }) {
  const services = await Promise.all(DEFAULT_SERVICES.map(item => probe(item.name, env[item.key] || item.fallback || "")));
  const payload = { checkedAt: new Date().toISOString(), services };
  return new Response(JSON.stringify(payload), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store, max-age=0", "access-control-allow-origin": "*" }
  });
}