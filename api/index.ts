import postgres from "postgres";

const databaseUrl = Bun.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required");
const sql = postgres(databaseUrl, { max: 5, idle_timeout: 20, connect_timeout: 10 });
const PROJECT_ID = "cybersengerr";
const ADMIN_PHONE = "79960712790";
const allowedOrigins = new Set([
  "https://nikitasibis5-web.github.io",
  "capacitor://localhost",
  "https://localhost",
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
  CREATE TABLE IF NOT EXISTS cf_ai_memory (
    user_id TEXT PRIMARY KEY,
    messages JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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
      let body: any;
      try { body = await req.json(); } catch { return json({ error: "invalid_json" }, 400, origin); }
      const post = body?.post;
      if (String(body?.authorPhone || "").replace(/\\D/g, "") !== ADMIN_PHONE) return json({ error: "forbidden" }, 403, origin);
      if (!post || typeof post.id !== "string" || typeof post.text !== "string") return json({ error: "invalid_post" }, 400, origin);
      const raw = JSON.stringify(post);
      if (raw.length > 1000000) return json({ error: "post_too_large" }, 413, origin);
      await sql`INSERT INTO cf_news_posts (id, data) VALUES (${post.id}, ${sql.json(post)}) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`;
      return json({ ok: true, post }, 201, origin);
    }

    if (path === "/api/ai/chat" && req.method === "POST") {
      const auth = req.headers.get("authorization") || "";
      const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
      const claims = token ? await verifyFirebaseToken(token) : null;
      if (!claims?.uid) return json({ error: "unauthorized" }, 401, origin);
      let body: any;
      try { body = await req.json(); } catch { return json({ error: "invalid_json" }, 400, origin); }
      const message = String(body?.message || "").trim().slice(0, 4000);
      if (!message) return json({ error: "empty_message" }, 400, origin);
      const oldRows = await sql`SELECT messages FROM cf_ai_memory WHERE user_id = ${claims.uid} LIMIT 1`;
      const history = oldRows.length && Array.isArray(oldRows[0].messages) ? oldRows[0].messages as any[] : [];
      const lower = message.toLowerCase();
      let reply = "";
      let mode = "cyberforce-core";
      const arithmetic = message.match(/^\s*(-?\d+(?:[.,]\d+)?)\s*([+*/-])\s*(-?\d+(?:[.,]\d+)?)\s*[?=]?\s*$/);
      if (/^(привет|здравствуй|хай|hello|hi|добрый день|доброе утро|добрый вечер)/i.test(lower)) {
        reply = "Привет! Я CyberForce AI — собственный помощник мессенджера. Пока я работаю на встроенном ядре: умею разбирать простые запросы, помогать с функциями CyberForce и создавать базовые заготовки. Что будем делать?";
      } else if (/(кто ты|как тебя зовут|ты кто)/i.test(lower)) {
        reply = "Я CyberForce AI. У меня собственное серверное ядро, обработка запросов и память последних сообщений этого чата. Сейчас это ранняя версия без большой обученной языковой нейросети — мы будем постепенно развивать её.";
      } else if (arithmetic) {
        const a = Number(arithmetic[1].replace(",", ".")), b = Number(arithmetic[3].replace(",", "."));
        const op = arithmetic[2];
        const value = op === "+" ? a+b : op === "-" ? a-b : op === "*" ? a*b : b === 0 ? null : a/b;
        reply = value === null ? "На ноль делить нельзя." : "Результат: " + value;
      } else if (/(киберфорс|cyberforce|мессенджер|аккаунт|регистрац|контакт|звон|тема|канал)/i.test(lower)) {
        reply = "Я могу помочь разобраться с CyberForce. Сейчас сообщения и часть профиля хранятся на устройстве, общая лента новостей синхронизируется через сервер. Напиши, что именно нужно настроить или исправить — разберём по шагам.";
      } else if (/(сделай|создай|напиши|сгенерируй).*(сайт|приложен|html|страниц|калькулятор|игр|бот)/i.test(lower)) {
        const title = message.replace(/[<>]/g, "").slice(0, 90);
        reply = "Вот стартовый HTML-проект для CyberForce Studio. Это базовая заготовка, а не результат обучения нейросети:\n\n```html\n<!doctype html>\n<html lang=\"ru\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>Мой проект</title>\n<style>body{font:16px system-ui;background:#101827;color:white;min-height:100vh;display:grid;place-items:center;margin:0}main{max-width:560px;padding:24px;border-radius:20px;background:#1d2b42}button{padding:12px 18px;border:0;border-radius:10px;background:#6c5ce7;color:white}</style>\n</head>\n<body><main><h1>Мой проект</h1><p>" + title.replace(/&/g, "&amp;") + "</p><button id=\"action\">Нажми</button><p id=\"result\"></p></main><script>document.getElementById('action').onclick=()=>document.getElementById('result').textContent='Работает!';<\/script></body>\n</html>\n```\nСкопируй код в CyberForce Studio и запусти предпросмотр. Если опишешь внешний вид и функции подробнее, я смогу точнее собрать следующий вариант.";
      } else if (/(помоги|объясни|как сделать|почему|ошибка|не работает)/i.test(lower)) {
        reply = "Давай разберёмся. Я пока не подключён к полноценной большой языковой модели, поэтому мне нужны детали: что ты нажимаешь, что должно произойти и какой текст ошибки появляется? По этим данным моё ядро сможет подобрать следующий шаг.";
      } else {
        reply = "Я получил сообщение и сохранил контекст диалога, но моё собственное ядро пока ограничено и не умеет свободно рассуждать как большая нейросеть. Я уже могу выполнять простые вычисления, отвечать о CyberForce и выдавать базовые шаблоны. Для более сложного ответа уточни задачу или пример.";
      }
      const next = [...history, { role: "user", content: message, at: Date.now() }, { role: "assistant", content: reply, at: Date.now() }].slice(-24);
      await sql`INSERT INTO cf_ai_memory (user_id, messages) VALUES (${claims.uid}, ${sql.json(next)})
        ON CONFLICT (user_id) DO UPDATE SET messages = EXCLUDED.messages, updated_at = NOW()`;
      return json({ reply, mode, memoryMessages: next.length }, 200, origin);
    }
    const prefix = "/api/accounts/";
    const key = path.startsWith(prefix) ? path.slice(prefix.length) : "";
    if (!key.startsWith("cf12:") || key.length !== 45 || ![...key.slice(5)].every(ch => "0123456789abcdef".includes(ch))) return json({ error: "not_found" }, 404, origin);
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
