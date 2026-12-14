import postgres from "postgres";

const databaseUrl = Bun.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required");
const sql = postgres(databaseUrl, { max: 5, idle_timeout: 20, connect_timeout: 10 });
const PROJECT_ID = "cybersengerr";
const ADMIN_PHONE = "79960712790";
const allowedOrigins = new Set([
  "https://nikitasibis5-web.github.io",
  "http://localhost:3000",
  "http://127.0.0.1:5500"
]);

await sql`
  CREATE TABLE IF NOT EXISTS cf_accounts (
    account_key TEXT PRIMARY KEY,
    data JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )
`;
await sql`
  CREATE TABLE IF NOT EXISTS cf_news_posts (
    id TEXT PRIMARY KEY,
    data JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )
`;

function json(data: unknown, status = 200, origin = "") {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": origin || "https://nikitasibis5-web.github.io",
      "Vary": "Origin"
    }
  });
}
function b64urlToBytes(value: string) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  const raw = atob(padded);
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}
let jwksCache: { keys: JsonWebKey[]; expires: number } | null = null;
async function verifyFirebaseToken(token: string) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const header = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[0])));
    const claims = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[1])));
    const now = Math.floor(Date.now() / 1000);
    if (header.alg !== "RS256" || !header.kid || claims.aud !== PROJECT_ID ||
        claims.iss !== "https://securetoken.google.com/" + PROJECT_ID ||
        !claims.sub || claims.exp <= now || claims.iat > now + 60) return null;
    if (!jwksCache || jwksCache.expires < Date.now()) {
      const response = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
      if (!response.ok) return null;
      const body = await response.json() as { keys: JsonWebKey[] };
      jwksCache = { keys: body.keys, expires: Date.now() + 50 * 60 * 1000 };
    }
    const jwk = jwksCache.keys.find(k => (k as any).kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const valid = await crypto.subtle.verify({ name: "RSASSA-PKCS1-v1_5" }, key, b64urlToBytes(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
    return valid ? claims : null;
  } catch {
    return null;
  }
}

Bun.serve({
  port: Number(Bun.env.PORT || 3000),
  async fetch(req) {
    const url = new URL(req.url);
    let path = url.pathname; while (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
    const origin = req.headers.get("origin") || "";
    if (origin && !allowedOrigins.has(origin)) return json({ error: "origin_not_allowed" }, 403, origin);
    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: {
        "Access-Control-Allow-Origin": origin || "https://nikitasibis5-web.github.io",
        "Access-Control-Allow-Methods": "GET, PUT, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Max-Age": "86400", "Vary": "Origin"
      }});
    }
    if (path === "/" || path === "/health") {
      try { await sql`SELECT 1`; return json({ ok: true, service: "CyberForce API", database: "connected" }, 200, origin); }
      catch { return json({ ok: false, error: "database_unavailable" }, 503, origin); }
    }
    if (path === "/api/news" && req.method === "GET") {
      const rows = await sql`SELECT data FROM cf_news_posts ORDER BY created_at ASC LIMIT 500`;
      return json({ posts: rows.map((row: any) => row.data) }, 200, origin);
    }
    if (path === "/api/news" && req.method === "POST") {
      const auth = req.headers.get("authorization") || "";
      const claims = auth.startsWith("Bearer ") ? await verifyFirebaseToken(auth.slice(7)) : null;
      const verifiedPhone = String((claims as any)?.phone_number || "").split("+").join("").split(" ").join("").split("-").join("");
      if (!claims || verifiedPhone !== ADMIN_PHONE) return json({ error: "forbidden" }, 403, origin);
      let body: any;
      try { body = await req.json(); } catch { return json({ error: "invalid_json" }, 400, origin); }
      const post = body?.post;
      if (!post || typeof post.id !== "string" || typeof post.text !== "string") return json({ error: "invalid_post" }, 400, origin);
      const raw = JSON.stringify(post);
      if (raw.length > 1000000) return json({ error: "post_too_large" }, 413, origin);
      await sql`INSERT INTO cf_news_posts (id, data) VALUES (${post.id}, ${sql.json(post)}) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`;
      return json({ ok: true, post }, 201, origin);
    }
    const prefix = "/api/accounts/";
    const key = path.startsWith(prefix) ? path.slice(prefix.length) : "";
    if (!key.startsWith("cf12:") || key.length !== 45 || ![...key.slice(5)].every(ch => "0123456789abcdef".includes(ch))) return json({ error: "not_found" }, 404, origin);
    const key = match[1];
    if (req.method === "GET") {
      const rows = await sql`SELECT account_key, data FROM cf_accounts WHERE account_key = ${key} LIMIT 1`;
      if (!rows.length) return json({ error: "account_not_found" }, 404, origin);
      return json({ key: rows[0].account_key, data: rows[0].data }, 200, origin);
    }
    if (req.method === "PUT") {
      let body: any;
      try { body = await req.json(); } catch { return json({ error: "invalid_json" }, 400, origin); }
      if (!body || typeof body.data !== "object" || body.data === null || Array.isArray(body.data)) return json({ error: "data_object_required" }, 400, origin);
      const raw = JSON.stringify(body.data);
      if (raw.length > 50000) return json({ error: "profile_too_large" }, 413, origin);
      await sql`
        INSERT INTO cf_accounts (account_key, data) VALUES (${key}, ${sql.json(body.data)})
        ON CONFLICT (account_key) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()
      `;
      return json({ ok: true, key }, 200, origin);
    }
    return json({ error: "method_not_allowed" }, 405, origin);
  }
});
