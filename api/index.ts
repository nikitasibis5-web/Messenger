import postgres from "postgres";

const databaseUrl = Bun.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required");
const sql = postgres(databaseUrl, { max: 5, idle_timeout: 20, connect_timeout: 10 });
const PROJECT_ID = "cybersengerr";
const ADMIN_PHONES = new Set(["79960712790", "79134760310"]);
const ADMIN_PHONE = "79960712790";
const allowedOrigins = new Set([
  "https://nikitasibis5-web.github.io",
  "https://localhost",
  "capacitor://localhost",
  "http://localhost",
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

await sql`
  CREATE TABLE IF NOT EXISTS cf_messages (
    id TEXT PRIMARY KEY,
    sender_uid TEXT NOT NULL,
    recipient_uid TEXT NOT NULL,
    data JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    delivered_at TIMESTAMPTZ
  )
`;
await sql`CREATE INDEX IF NOT EXISTS cf_messages_inbox_idx ON cf_messages (recipient_uid, delivered_at, created_at)`;

await sql`
  CREATE TABLE IF NOT EXISTS cf_sync_items (
    uid TEXT NOT NULL,
    type TEXT NOT NULL,
    id TEXT NOT NULL,
    data JSONB NOT NULL,
    updated_at BIGINT NOT NULL DEFAULT 0,
    PRIMARY KEY (uid, type, id)
  )
`;
await sql`CREATE INDEX IF NOT EXISTS cf_sync_items_uid_idx ON cf_sync_items (uid, updated_at)`;

async function directoryKey(phone: string) {
  const clean = String(phone || "").replace(/\D/g, "").slice(0, 15);
  if (clean.length < 10) return "";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("cf.salt.12|" + clean));
  const hex = [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, "0")).join("");
  return "cf12:" + hex.slice(0, 40);
}
async function accountOwnedBy(uid: string, phone: string) {
  const key = await directoryKey(phone);
  if (!key || !uid) return false;
  const rows = await sql`SELECT data FROM cf_accounts WHERE account_key = ${key} LIMIT 1`;
  return !!rows.length && String((rows[0].data as any)?.uid || "") === uid;
}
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
      try { await sql`SELECT 1`; return json({ ok: true, service: "Pigeon Mail API", database: "connected" }, 200, origin); }
      catch { return json({ ok: false, error: "database_unavailable" }, 503, origin); }
    }
    if (path === "/api/sync" && req.method === "GET") {
      const auth = req.headers.get("authorization") || "";
      const claims = auth.startsWith("Bearer ") ? await verifyFirebaseToken(auth.slice(7)) : null;
      if (!claims) return json({ error: "unauthorized" }, 401, origin);
      const rows = await sql`SELECT type, id, data FROM cf_sync_items
        WHERE uid = ${claims.sub} ORDER BY updated_at ASC LIMIT 5000`;
      return json({ items: rows.map((row: any) => ({ type: row.type, id: row.id, data: row.data })) }, 200, origin);
    }
    if (path === "/api/sync" && req.method === "POST") {
      const auth = req.headers.get("authorization") || "";
      const claims = auth.startsWith("Bearer ") ? await verifyFirebaseToken(auth.slice(7)) : null;
      if (!claims) return json({ error: "unauthorized" }, 401, origin);
      let body: any;
      try { body = await req.json(); } catch { return json({ error: "invalid_json" }, 400, origin); }
      if (!Array.isArray(body?.items) || body.items.length < 1 || body.items.length > 20) {
        return json({ error: "invalid_sync_batch" }, 400, origin);
      }
      let totalBytes = 0;
      const allowedTypes = new Set(["profile", "chat", "message", "story"]);
      for (const item of body.items) {
        if (!item || !allowedTypes.has(item.type) || typeof item.id !== "string" ||
            !item.id.length || item.id.length > 256 || !item.data ||
            typeof item.data !== "object" || Array.isArray(item.data)) {
          return json({ error: "invalid_sync_item" }, 400, origin);
        }
        const raw = JSON.stringify(item.data);
        totalBytes += new TextEncoder().encode(raw).byteLength;
        if (totalBytes > 12000000) return json({ error: "sync_batch_too_large" }, 413, origin);
      }
      for (const item of body.items) {
        const updatedAt = Number(item.data._cfUpdatedAt || item.data.updatedAt ||
          item.data.lastTs || item.data.ts) || Date.now();
        await sql`INSERT INTO cf_sync_items (uid, type, id, data, updated_at)
          VALUES (${claims.sub}, ${item.type}, ${item.id}, ${sql.json(item.data)}, ${updatedAt})
          ON CONFLICT (uid, type, id) DO UPDATE
          SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at
          WHERE cf_sync_items.updated_at <= EXCLUDED.updated_at`;
      }
      return json({ ok: true, saved: body.items.length }, 200, origin);
    }
    if (path === "/api/messages" && req.method === "POST") {
      const auth = req.headers.get("authorization") || "";
      const claims = auth.startsWith("Bearer ") ? await verifyFirebaseToken(auth.slice(7)) : null;
      if (!claims) return json({ error: "unauthorized" }, 401, origin);
      let body: any;
      try { body = await req.json(); } catch { return json({ error: "invalid_json" }, 400, origin); }
      const recipientUid = String(body?.recipientUid || "");
      const message = body?.message;
      if (!recipientUid || recipientUid.length > 128 || !message || typeof message !== "object" ||
          typeof message.msgId !== "string" || message.msgId.length > 100 ||
          typeof message.kind !== "string" || !["text","image","audio","video","sticker","location","poll"].includes(message.kind)) {
        return json({ error: "invalid_message" }, 400, origin);
      }
      const raw = JSON.stringify(message);
      if (raw.length > 2500000) return json({ error: "message_too_large" }, 413, origin);
      const target = await sql`SELECT 1 FROM cf_accounts WHERE data->>'uid' = ${recipientUid} LIMIT 1`;
      if (!target.length) return json({ error: "recipient_not_found" }, 404, origin);
      const senderPhone = String(body.senderPhone || "").replace(/\D/g, "").slice(0,15);
      if (senderPhone.length < 10) return json({ error: "sender_phone_required" }, 400, origin);
      if (!(await accountOwnedBy(claims.sub, senderPhone))) return json({ error: "sender_account_mismatch" }, 403, origin);
      const record = { ...message, senderPhone, senderName: String(body.senderName || "Пользователь").slice(0,80), senderUid: claims.sub };
      const storageId = claims.sub + ":" + recipientUid + ":" + message.msgId;
      await sql`INSERT INTO cf_messages (id, sender_uid, recipient_uid, data)
        VALUES (${storageId}, ${claims.sub}, ${recipientUid}, ${sql.json(record)})
        ON CONFLICT (id) DO NOTHING`;
      return json({ ok: true, id: storageId }, 201, origin);
    }
    if (path === "/api/messages/inbox" && req.method === "GET") {
      const auth = req.headers.get("authorization") || "";
      const claims = auth.startsWith("Bearer ") ? await verifyFirebaseToken(auth.slice(7)) : null;
      if (!claims) return json({ error: "unauthorized" }, 401, origin);
      const rows = await sql`SELECT id, data FROM cf_messages
        WHERE recipient_uid = ${claims.sub} AND delivered_at IS NULL
        ORDER BY created_at ASC LIMIT 100`;
      return json({ messages: rows.map((row: any) => ({ id: row.id, ...row.data })) }, 200, origin);
    }
    if (path === "/api/messages/ack" && req.method === "POST") {
      const auth = req.headers.get("authorization") || "";
      const claims = auth.startsWith("Bearer ") ? await verifyFirebaseToken(auth.slice(7)) : null;
      if (!claims) return json({ error: "unauthorized" }, 401, origin);
      let body: any;
      try { body = await req.json(); } catch { return json({ error: "invalid_json" }, 400, origin); }
      const ids = Array.isArray(body?.ids) ? body.ids.filter((id: any) => typeof id === "string" && id.length <= 100).slice(0,100) : [];
      if (ids.length) await sql`UPDATE cf_messages SET delivered_at = NOW()
        WHERE recipient_uid = ${claims.sub} AND id = ANY(${ids}) AND delivered_at IS NULL`;
      return json({ ok: true, acknowledged: ids.length }, 200, origin);
    }
    if (path === "/api/news" && req.method === "GET") {
      const rows = await sql`SELECT data FROM cf_news_posts ORDER BY created_at ASC LIMIT 500`;
      return json({ posts: rows.map((row: any) => row.data) }, 200, origin);
    }
    if (path === "/api/news" && req.method === "POST") {
      const auth = req.headers.get("authorization") || "";
      const claims = auth.startsWith("Bearer ") ? await verifyFirebaseToken(auth.slice(7)) : null;
      if (!claims) return json({ error: "unauthorized" }, 401, origin);
      let body: any;
      try { body = await req.json(); } catch { return json({ error: "invalid_json" }, 400, origin); }
      const post = body?.post;
      const authorPhone = String(body?.authorPhone || "").replace(/\\D/g, "").slice(0, 15);
      if (!ADMIN_PHONES.has(authorPhone) || !(await accountOwnedBy(claims.sub, authorPhone))) return json({ error: "forbidden" }, 403, origin);
      if (!post || typeof post.id !== "string" || typeof post.text !== "string") return json({ error: "invalid_post" }, 400, origin);
      const raw = JSON.stringify(post);
      if (raw.length > 1000000) return json({ error: "post_too_large" }, 413, origin);
      await sql`INSERT INTO cf_news_posts (id, data) VALUES (${post.id}, ${sql.json(post)}) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`;
      return json({ ok: true, post }, 201, origin);
    }
    const prefix = "/api/accounts/";
    const key = path.startsWith(prefix) ? path.slice(prefix.length) : "";
    if (!key.startsWith("cf12:") || key.length !== 45 || ![...key.slice(5)].every(ch => "0123456789abcdef".includes(ch))) return json({ error: "not_found" }, 404, origin);
    if (req.method === "GET") {
      const rows = await sql`SELECT account_key, data FROM cf_accounts WHERE account_key = ${key} LIMIT 1`;
      if (!rows.length) return json({ error: "account_not_found" }, 404, origin);
      const data = rows[0].data || {};
      const publicProfile = {
        uid: String(data.uid || ""),
        n: String(data.n || "").slice(0, 80),
        b: String(data.b || "").slice(0, 240),
        xp: Number(data.xp) || 0,
        lv: Number(data.lv) || 1,
        th: String(data.th || "cyber").slice(0, 40),
        pendingVerification: !!data.pendingVerification
      };
      return json({ key: rows[0].account_key, data: publicProfile }, 200, origin);
    }
    if (req.method === "PUT") {
      const auth = req.headers.get("authorization") || "";
      const claims = auth.startsWith("Bearer ") ? await verifyFirebaseToken(auth.slice(7)) : null;
      if (!claims) return json({ error: "unauthorized" }, 401, origin);
      let body: any;
      try { body = await req.json(); } catch { return json({ error: "invalid_json" }, 400, origin); }
      if (!body || typeof body.data !== "object" || body.data === null || Array.isArray(body.data)) return json({ error: "data_object_required" }, 400, origin);
      const phone = String(body.data.phone || "").replace(/\D/g, "").slice(0, 15);
      if (!phone || await directoryKey(phone) !== key) return json({ error: "account_phone_mismatch" }, 400, origin);
      if (String(body.data.uid || "") !== claims.sub) return json({ error: "account_uid_mismatch" }, 403, origin);
      const raw = JSON.stringify(body.data);
      if (raw.length > 50000) return json({ error: "profile_too_large" }, 413, origin);
      const existing = await sql`SELECT data FROM cf_accounts WHERE account_key = ${key} LIMIT 1`;
      if (existing.length && existing[0].data?.uid && existing[0].data.uid !== claims.sub) return json({ error: "phone_already_linked" }, 409, origin);
      const another = await sql`SELECT account_key FROM cf_accounts WHERE data->>'uid' = ${claims.sub} AND account_key <> ${key} LIMIT 1`;
      if (another.length) return json({ error: "uid_already_linked" }, 409, origin);
      const saved = await sql`
        INSERT INTO cf_accounts (account_key, data) VALUES (${key}, ${sql.json(body.data)})
        ON CONFLICT (account_key) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()
        WHERE cf_accounts.data->>'uid' IS NULL OR cf_accounts.data->>'uid' = ${claims.sub}
        RETURNING account_key
      `;
      if (!saved.length) return json({ error: "phone_already_linked" }, 409, origin);
      return json({ ok: true, key }, 200, origin);
    }
    return json({ error: "method_not_allowed" }, 405, origin);
  }
});