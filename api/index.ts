import postgres from "postgres";
import { AccessToken } from "livekit-server-sdk";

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
    item_type TEXT NOT NULL,
    item_id TEXT NOT NULL,
    data JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (uid, item_type, item_id)
  )
`;
await sql`CREATE INDEX IF NOT EXISTS cf_sync_items_updated_idx ON cf_sync_items (uid, updated_at)`;
await sql`
  CREATE TABLE IF NOT EXISTS cf_auth_users (
    uid TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )
`;
await sql`
  CREATE TABLE IF NOT EXISTS cf_email_otps (
    challenge_id TEXT PRIMARY KEY, email TEXT NOT NULL, purpose TEXT NOT NULL,
    code_hash TEXT NOT NULL, payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    attempts INTEGER NOT NULL DEFAULT 0, expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )
`;
await sql`CREATE INDEX IF NOT EXISTS cf_email_otps_email_created_idx ON cf_email_otps (email, created_at)`;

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

function bytesToBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
async function signCustomSession(uid: string, email: string) {
  const secret = Bun.env.AUTH_SECRET || "";
  if (secret.length < 32) throw new Error("auth_not_configured");
  const now = Math.floor(Date.now() / 1000);
  const payload = bytesToBase64Url(new TextEncoder().encode(JSON.stringify({
    sub: uid, email, iat: now, exp: now + 60 * 60 * 24 * 30, iss: "pigeon-mail"
  })));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)));
  return payload + "." + bytesToBase64Url(signature);
}
async function verifyCustomSession(token: string) {
  try {
    const secret = Bun.env.AUTH_SECRET || "";
    if (secret.length < 32) return null;
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    const valid = await crypto.subtle.verify("HMAC", key, b64urlToBytes(parts[1]), new TextEncoder().encode(parts[0]));
    if (!valid) return null;
    const claims = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[0])));
    const now = Math.floor(Date.now() / 1000);
    if (claims.iss !== "pigeon-mail" || !claims.sub || !claims.exp || claims.exp <= now) return null;
    return claims;
  } catch {
    return null;
  }
}
async function verifyRequestToken(req: Request) {
  const auth = req.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  const token = auth.slice(7);
  return await verifyFirebaseToken(token) || await verifyCustomSession(token);
}
function authReady(origin: string) {
  return (Bun.env.AUTH_SECRET || "").length >= 32 ? null :
    json({ error: "auth_not_configured" }, 503, origin);
}

function hex(bytes: Uint8Array) { return [...bytes].map(x => x.toString(16).padStart(2, "0")).join(""); }
async function otpDigest(id: string, code: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode((Bun.env.AUTH_SECRET || "") + "|" + id + "|" + code));
  return hex(new Uint8Array(digest));
}
async function createEmailChallenge(email: string, purpose: string, payload: any) {
  const apiKey = Bun.env.RESEND_API_KEY || "", from = Bun.env.EMAIL_FROM || "";
  if (!apiKey || !from) throw new Error("email_not_configured");
  const recent = await sql`SELECT COUNT(*)::int AS count FROM cf_email_otps WHERE email = ${email} AND created_at > NOW() - INTERVAL '10 minutes'`;
  if (Number(recent[0]?.count || 0) >= 4) throw new Error("email_rate_limited");
  const id = crypto.randomUUID(), random = new Uint32Array(1); crypto.getRandomValues(random);
  const code = String(random[0] % 1000000).padStart(6, "0"), hash = await otpDigest(id, code);
  await sql`INSERT INTO cf_email_otps (challenge_id,email,purpose,code_hash,payload,expires_at)
    VALUES (${id},${email},${purpose},${hash},${sql.json(payload)},NOW()+INTERVAL '10 minutes')`;
  const sent = await fetch("https://api.resend.com/emails", { method:"POST",
    headers:{"Authorization":"Bearer "+apiKey,"Content-Type":"application/json"},
    body:JSON.stringify({from,to:[email],subject:"Код подтверждения Pigeon Mail",
      html:"<div style='font-family:Arial,sans-serif;max-width:460px;margin:auto;padding:24px;color:#182033'><h2>Pigeon Mail</h2><p>Твой код подтверждения:</p><div style='font-size:32px;font-weight:700;letter-spacing:8px;padding:18px;background:#eef0ff;border-radius:12px;text-align:center'>"+code+"</div><p>Код действует 10 минут. Никому его не сообщай.</p></div>"})});
  if (!sent.ok) { await sql`DELETE FROM cf_email_otps WHERE challenge_id = ${id}`; throw new Error("email_delivery_failed"); }
  return id;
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
if (path === "/api/auth/register/start" && req.method === "POST") {
      const unavailable=authReady(origin); if(unavailable)return unavailable;
      let body:any; try{body=await req.json()}catch{return json({error:"invalid_json"},400,origin)}
      const email=String(body?.email||"").trim().toLowerCase(), password=String(body?.password||"");
      const phone=String(body?.phone||"").replace(/\D/g,"").slice(0,15), name=String(body?.name||"").trim().slice(0,80);
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return json({error:"invalid_email"},400,origin);
      if(password.length<6||password.length>200)return json({error:"weak_password"},400,origin);
      if(phone.length<10||name.length<2)return json({error:"invalid_profile"},400,origin);
      const usedEmail=await sql`SELECT 1 FROM cf_auth_users WHERE email=${email} LIMIT 1`;
      if(usedEmail.length)return json({error:"email_already_in_use"},409,origin);
      const key=await directoryKey(phone),usedPhone=await sql`SELECT 1 FROM cf_accounts WHERE account_key=${key} LIMIT 1`;
      if(usedPhone.length)return json({error:"account_already_exists"},409,origin);
      try{const passwordHash=await Bun.password.hash(password),challengeId=await createEmailChallenge(email,"register",{phone,name,passwordHash});return json({ok:true,challengeId,expiresIn:600},200,origin)}
      catch(e:any){const c=String(e?.message||"");return json({error:c==="email_not_configured"?c:c==="email_rate_limited"?c:"email_delivery_failed"},c==="email_not_configured"?503:c==="email_rate_limited"?429:502,origin)}
    }
    if (path === "/api/auth/login/start" && req.method === "POST") {
      const unavailable=authReady(origin); if(unavailable)return unavailable;
      let body:any;try{body=await req.json()}catch{return json({error:"invalid_json"},400,origin)}
      const email=String(body?.email||"").trim().toLowerCase(),password=String(body?.password||""),phone=String(body?.phone||"").replace(/\D/g,"").slice(0,15);
      if(phone.length<10||phone.length>15)return json({error:"invalid_profile"},400,origin);
      const rows=await sql`SELECT uid,email,password_hash,phone FROM cf_auth_users WHERE email=${email} LIMIT 1`;
      if(!rows.length)return json({error:"account_not_found"},404,origin);
      if(!(await Bun.password.verify(password,rows[0].password_hash))||String(rows[0].phone||"").replace(/\D/g,"")!==phone)return json({error:"invalid_credentials"},401,origin);
      try{const challengeId=await createEmailChallenge(email,"login",{uid:String(rows[0].uid)});return json({ok:true,challengeId,expiresIn:600},200,origin)}
      catch(e:any){const c=String(e?.message||"");return json({error:c==="email_not_configured"?c:c==="email_rate_limited"?c:"email_delivery_failed"},c==="email_not_configured"?503:c==="email_rate_limited"?429:502,origin)}
    }
    if (path === "/api/auth/legacy/start" && req.method === "POST") {
      const unavailable=authReady(origin);if(unavailable)return unavailable;
      const auth=req.headers.get("authorization")||"",claims=auth.startsWith("Bearer ")?await verifyFirebaseToken(auth.slice(7)):null;
      if(!claims?.sub||!claims?.email)return json({error:"legacy_auth_required"},401,origin);
      let body:any;try{body=await req.json()}catch{return json({error:"invalid_json"},400,origin)}
      const email=String(body?.email||"").trim().toLowerCase(),password=String(body?.password||"");
      const phone=String(body?.phone||"").replace(/\D/g,"").slice(0,15),name=String(body?.name||"Пользователь").trim().slice(0,80)||"Пользователь";
      if(email!==String(claims.email).toLowerCase()||password.length<6||phone.length<10)return json({error:"invalid_legacy_account"},400,origin);
      const key=await directoryKey(phone),existing=await sql`SELECT data FROM cf_accounts WHERE account_key=${key} LIMIT 1`;
      if(existing.length&&String(existing[0].data?.uid||"")!==String(claims.sub))return json({error:"account_already_exists"},409,origin);
      try{const passwordHash=await Bun.password.hash(password),challengeId=await createEmailChallenge(email,"legacy",{uid:String(claims.sub),phone,name,passwordHash});return json({ok:true,challengeId,expiresIn:600},200,origin)}
      catch(e:any){const c=String(e?.message||"");return json({error:c==="email_not_configured"?c:c==="email_rate_limited"?c:"email_delivery_failed"},c==="email_not_configured"?503:c==="email_rate_limited"?429:502,origin)}
    }
    if (path === "/api/auth/verify-email-code" && req.method === "POST") {
      const unavailable=authReady(origin);if(unavailable)return unavailable;
      let body:any;try{body=await req.json()}catch{return json({error:"invalid_json"},400,origin)}
      const id=String(body?.challengeId||""),code=String(body?.code||"").replace(/\D/g,"");
      if(!id||code.length!==6)return json({error:"invalid_code"},400,origin);
      const rows=await sql`SELECT * FROM cf_email_otps WHERE challenge_id=${id} AND expires_at>NOW() LIMIT 1`;
      if(!rows.length)return json({error:"code_expired"},410,origin);
      const row=rows[0];if(Number(row.attempts)>=5){await sql`DELETE FROM cf_email_otps WHERE challenge_id=${id}`;return json({error:"too_many_attempts"},429,origin)}
      if(await otpDigest(id,code)!==String(row.code_hash)){await sql`UPDATE cf_email_otps SET attempts=attempts+1 WHERE challenge_id=${id}`;return json({error:"invalid_code"},401,origin)}
      await sql`DELETE FROM cf_email_otps WHERE challenge_id=${id}`;
      const p=row.payload||{};let uid="",phone="",name="";
      if(row.purpose==="register"){
        uid=crypto.randomUUID();phone=String(p.phone);name=String(p.name);
        try{await sql.begin(async(tx:any)=>{const key=await directoryKey(phone),profile={uid,phone,n:name,b:"",xp:0,lv:1,th:"cyber",pendingVerification:false,ts:Date.now()};await tx`INSERT INTO cf_auth_users(uid,email,password_hash,phone) VALUES(${uid},${row.email},${p.passwordHash},${phone})`;await tx`INSERT INTO cf_accounts(account_key,data) VALUES(${key},${tx.json(profile)})`})}
        catch(e:any){if(e?.code==="23505")return json({error:"account_already_exists"},409,origin);throw e}
      }else if(row.purpose==="login"){
        const users=await sql`SELECT uid,email,phone FROM cf_auth_users WHERE uid=${String(p.uid)} AND email=${String(row.email)} LIMIT 1`;
        if(!users.length)return json({error:"account_not_found"},404,origin);
        uid=String(users[0].uid);phone=String(users[0].phone);const key=await directoryKey(phone),accounts=await sql`SELECT data FROM cf_accounts WHERE account_key=${key} LIMIT 1`;name=String(accounts[0]?.data?.n||"Пользователь");
      }else if(row.purpose==="legacy"){
        uid=String(p.uid);phone=String(p.phone);name=String(p.name);const key=await directoryKey(phone);
        try{await sql.begin(async(tx:any)=>{const existing=await tx`SELECT data FROM cf_accounts WHERE account_key=${key} LIMIT 1`;if(existing.length&&String(existing[0].data?.uid||"")!==uid)throw new Error("account_already_exists");await tx`INSERT INTO cf_auth_users(uid,email,password_hash,phone) VALUES(${uid},${row.email},${p.passwordHash},${phone}) ON CONFLICT(uid) DO UPDATE SET email=EXCLUDED.email,password_hash=EXCLUDED.password_hash,phone=EXCLUDED.phone,updated_at=NOW()`;const profile=existing[0]?.data||{uid,phone,n:name,b:"",xp:0,lv:1,th:"cyber",pendingVerification:false,ts:Date.now()};profile.uid=uid;profile.phone=phone;profile.n=name;await tx`INSERT INTO cf_accounts(account_key,data) VALUES(${key},${tx.json(profile)}) ON CONFLICT(account_key) DO UPDATE SET data=EXCLUDED.data,updated_at=NOW()`})}
        catch(e:any){if(String(e?.message||"").includes("account_already_exists")||e?.code==="23505")return json({error:"account_already_exists"},409,origin);throw e}
      }else return json({error:"invalid_challenge"},400,origin);
      const token=await signCustomSession(uid,String(row.email));return json({token,user:{uid,email:String(row.email),phone,name}},200,origin);
    }
        if (path === "/api/auth/migrate" && req.method === "POST") {
      const unavailable = authReady(origin); if (unavailable) return unavailable;
      const auth = req.headers.get("authorization") || "";
      const firebaseClaims = auth.startsWith("Bearer ") ? await verifyFirebaseToken(auth.slice(7)) : null;
      if (!firebaseClaims?.sub || !firebaseClaims?.email)
        return json({ error: "legacy_auth_required" }, 401, origin);
      let body: any;
      try { body = await req.json(); } catch { return json({ error: "invalid_json" }, 400, origin); }
      const email = String(body?.email || "").trim().toLowerCase();
      const password = String(body?.password || "");
      const phone = String(body?.phone || "").replace(/\D/g, "").slice(0, 15);
      const name = String(body?.name || "Пользователь").trim().slice(0, 80) || "Пользователь";
      if (email !== String(firebaseClaims.email).toLowerCase() || password.length < 6 || password.length > 200 ||
          phone.length < 10 || phone.length > 15)
        return json({ error: "invalid_migration_data" }, 400, origin);
      const key = await directoryKey(phone);
      const passwordHash = await Bun.password.hash(password);
      try {
        await sql.begin(async (tx: any) => {
          const existing = await tx`SELECT data FROM cf_accounts WHERE account_key = ${key} LIMIT 1`;
          if (existing.length && String(existing[0].data?.uid || "") !== String(firebaseClaims.sub))
            throw new Error("phone_already_linked");
          if (ADMIN_PHONES.has(phone) && !existing.length)
            throw new Error("admin_phone_not_owned");
          const linked = await tx`SELECT uid FROM cf_auth_users WHERE email = ${email} AND uid <> ${String(firebaseClaims.sub)} LIMIT 1`;
          if (linked.length) throw new Error("email_already_linked");
          await tx`INSERT INTO cf_auth_users (uid, email, password_hash, phone)
            VALUES (${String(firebaseClaims.sub)}, ${email}, ${passwordHash}, ${phone})
            ON CONFLICT (uid) DO UPDATE SET email = EXCLUDED.email, password_hash = EXCLUDED.password_hash,
              phone = EXCLUDED.phone, updated_at = NOW()`;
          if (existing.length) {
            await tx`UPDATE cf_accounts SET data = data || ${tx.json({ phone, n: name })}, updated_at = NOW()
              WHERE account_key = ${key} AND data->>'uid' = ${String(firebaseClaims.sub)}`;
          } else {
            const profile = { uid: String(firebaseClaims.sub), phone, n: name, b: "", xp: 0, lv: 1, th: "cyber", pendingVerification: false, ts: Date.now() };
            await tx`INSERT INTO cf_accounts (account_key, data) VALUES (${key}, ${tx.json(profile)})`;
          }
        });
      } catch (error: any) {
        const message = String(error?.message || "");
        if (message.includes("phone_already_linked") || message.includes("email_already_linked") || error?.code === "23505")
          return json({ error: "account_link_conflict" }, 409, origin);
        throw error;
      }
      const token = await signCustomSession(String(firebaseClaims.sub), email);
      return json({ token, user: { uid: String(firebaseClaims.sub), email, phone, name } }, 200, origin);
    }
    if (path === "/api/auth/me" && req.method === "GET") {
      const claims = await verifyRequestToken(req);
      if (!claims?.sub) return json({ error: "unauthorized" }, 401, origin);
      const rows = await sql`SELECT uid, email, phone FROM cf_auth_users WHERE uid = ${String(claims.sub)} LIMIT 1`;
      if (!rows.length) return json({ error: "session_not_found" }, 401, origin);
      const key = await directoryKey(String(rows[0].phone));
      const account = await sql`SELECT data FROM cf_accounts WHERE account_key = ${key} LIMIT 1`;
      const data = account[0]?.data || {};
      return json({ user: {
        uid: String(rows[0].uid), email: String(rows[0].email), phone: String(rows[0].phone),
        name: String(data.n || "Пользователь")
      } }, 200, origin);
    }
    if (path === "/api/admin/me" && req.method === "GET") {
      const claims = await verifyRequestToken(req);
      if (!claims?.sub) return json({ error: "unauthorized" }, 401, origin);
      const users = await sql`SELECT uid, phone FROM cf_auth_users WHERE uid = ${String(claims.sub)} LIMIT 1`;
      if (!users.length) return json({ error: "session_not_found" }, 401, origin);
      const phone = String(users[0].phone || "").replace(/\D/g, "").slice(0, 15);
      if (!ADMIN_PHONES.has(phone) || !(await accountOwnedBy(String(claims.sub), phone)))
        return json({ error: "forbidden" }, 403, origin);
      return json({ isAdmin: true, role: "admin", phone }, 200, origin);
    }
    if (path === "/api/calls/livekit-token" && req.method === "POST") {
      const claims = await verifyRequestToken(req);
      if (!claims?.sub) return json({ error: "unauthorized" }, 401, origin);
      const apiKey = Bun.env.LIVEKIT_API_KEY || "";
      const apiSecret = Bun.env.LIVEKIT_API_SECRET || "";
      const serverUrl = Bun.env.LIVEKIT_URL || "wss://sibkuty-zgcij8vn.livekit.cloud";
      if (!apiKey || !apiSecret) return json({ error: "livekit_not_configured" }, 503, origin);
      let body: any;
      try { body = await req.json(); } catch { return json({ error: "invalid_json" }, 400, origin); }
      const peerUid = String(body?.peerUid || "").slice(0, 128);
      const callType = body?.callType === "video" ? "video" : "audio";
      if (!peerUid || peerUid === String(claims.sub)) return json({ error: "invalid_peer" }, 400, origin);
      const participants = await sql`SELECT uid, phone FROM cf_auth_users WHERE uid = ANY(${[String(claims.sub), peerUid]})`;
      if (participants.length !== 2) return json({ error: "participant_not_found" }, 404, origin);
      const pair = participants.map((row: any) => String(row.uid)).sort().join(":");
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("pigeon-livekit-v1|" + pair));
      const roomName = "pm-" + [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 40);
      const me = participants.find((row: any) => String(row.uid) === String(claims.sub));
      const accountKey = await directoryKey(String(me.phone));
      const profile = await sql`SELECT data FROM cf_accounts WHERE account_key = ${accountKey} LIMIT 1`;
      const token = new AccessToken(apiKey, apiSecret, {
        identity: "u-" + String(claims.sub),
        name: String(profile[0]?.data?.n || "Пользователь").slice(0, 80),
        ttl: "10m"
      });
      token.addGrant({ roomJoin: true, room: roomName, canPublish: true, canSubscribe: true });
      const participantToken = await token.toJwt();
      return json({ server_url: serverUrl, participant_token: participantToken, room_name: roomName, call_type: callType }, 201, origin);
    }
    if (path === "/api/sync" && req.method === "GET") {
      const claims = await verifyRequestToken(req);
      if (!claims) return json({ error: "unauthorized" }, 401, origin);
      const rows = await sql`SELECT item_type, item_id, data FROM cf_sync_items
        WHERE uid = ${claims.sub} ORDER BY updated_at ASC LIMIT 5000`;
      return json({ items: rows.map((row: any) => ({ type: row.item_type, id: row.item_id, data: row.data })) }, 200, origin);
    }
    if (path === "/api/sync" && req.method === "POST") {
      const claims = await verifyRequestToken(req);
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
        await sql`INSERT INTO cf_sync_items (uid, item_type, item_id, data, updated_at)
          VALUES (${claims.sub}, ${item.type}, ${item.id}, ${sql.json(item.data)}, to_timestamp(${updatedAt} / 1000.0))
          ON CONFLICT (uid, item_type, item_id) DO UPDATE
          SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at
          WHERE cf_sync_items.updated_at <= EXCLUDED.updated_at`;
      }
      return json({ ok: true, saved: body.items.length }, 200, origin);
    }
    if (path === "/api/moderation/report" && req.method === "POST") {
      const claims = await verifyRequestToken(req);
      if (!claims?.sub) return json({ error: "unauthorized" }, 401, origin);
      let body: any;
      try { body = await req.json(); } catch { return json({ error: "invalid_json" }, 400, origin); }
      const senderPhone = String(body?.senderPhone || "").replace(/\D/g, "").slice(0, 15);
      const recipientPhone = String(body?.recipientPhone || "").replace(/\D/g, "").slice(0, 15);
      const channelId = String(body?.channelId || "").slice(0, 256);
      const incident = body?.incident;
      if (senderPhone.length < 10 || recipientPhone.length < 10 || !channelId ||
          !incident || typeof incident !== "object" || Array.isArray(incident)) {
        return json({ error: "invalid_report" }, 400, origin);
      }
      if (!(await accountOwnedBy(String(claims.sub), senderPhone))) return json({ error: "sender_account_mismatch" }, 403, origin);
      const channels = await sql`SELECT data FROM cf_sync_items
        WHERE uid = ${String(claims.sub)} AND item_type = 'chat' AND item_id = ${channelId} LIMIT 1`;
      const channel = channels[0]?.data || {};
      const admins = Array.isArray(channel.admins) ? channel.admins.map((p: any) => String(p || "").replace(/\D/g, "")) : [];
      const members = Array.isArray(channel.members) ? channel.members.map((p: any) => String(p || "").replace(/\D/g, "")) : [];
      const senderIsAdmin = admins.includes(senderPhone);
      const senderIsMember = members.includes(senderPhone) || senderIsAdmin;
      const recipientIsMember = members.includes(recipientPhone) || admins.includes(recipientPhone);
      const selfReport = senderPhone === recipientPhone && senderIsMember;
      if (!channel.isChannel || !channel.commentsAI?.enabled || (!senderIsAdmin && !selfReport) || !recipientIsMember)
        return json({ error: "channel_or_report_not_authorized" }, 403, origin);
      const recipients = await sql`SELECT data FROM cf_accounts WHERE data->>'phone' = ${recipientPhone} LIMIT 1`;
      const recipientUid = String(recipients[0]?.data?.uid || "");
      if (!recipientUid || recipientUid === String(claims.sub)) return json({ error: "recipient_not_found" }, 404, origin);
      const messages = Array.isArray(incident.messages) ? incident.messages.slice(0, 30).map((m: any) => ({
        author: String(m?.author || "Участник").slice(0, 80),
        text: String(m?.text || "").slice(0, 1000),
        ts: Number(m?.ts) || Date.now()
      })) : [];
      const report = {
        incidentId: String(incident.id || crypto.randomUUID()).slice(0, 100),
        channelId,
        channelName: String(channel.name || incident.channelName || "Канал").slice(0, 100),
        severity: String(incident.severity || "low").slice(0, 20),
        action: String(incident.action || "review").slice(0, 20),
        reason: String(incident.reason || "Нарушение правил канала").slice(0, 500),
        evidenceSummary: String(incident.evidenceSummary || "").slice(0, 1200),
        messages,
        createdAt: Number(incident.ts) || Date.now()
      };
      const msgId = "moderation_" + crypto.randomUUID();
      const record = {
        msgId, kind: "ai_report", report, senderPhone,
        senderName: "ИИ-модератор · " + report.channelName,
        senderUid: String(claims.sub), ts: Date.now(), time: new Date().toISOString()
      };
      const storageId = String(claims.sub) + ":" + recipientUid + ":" + msgId;
      await sql`INSERT INTO cf_messages (id, sender_uid, recipient_uid, data)
        VALUES (${storageId}, ${String(claims.sub)}, ${recipientUid}, ${sql.json(record)})
        ON CONFLICT (id) DO NOTHING`;
      return json({ ok: true, id: storageId }, 201, origin);
    }
    if (path === "/api/messages" && req.method === "POST") {
      const claims = await verifyRequestToken(req);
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
      const claims = await verifyRequestToken(req);
      if (!claims) return json({ error: "unauthorized" }, 401, origin);
      const rows = await sql`SELECT id, data FROM cf_messages
        WHERE recipient_uid = ${claims.sub} AND delivered_at IS NULL
        ORDER BY created_at ASC LIMIT 100`;
      return json({ messages: rows.map((row: any) => ({ id: row.id, ...row.data })) }, 200, origin);
    }
    if (path === "/api/messages/ack" && req.method === "POST") {
      const claims = await verifyRequestToken(req);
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
      const claims = await verifyRequestToken(req);
      if (!claims) return json({ error: "unauthorized" }, 401, origin);
      let body: any;
      try { body = await req.json(); } catch { return json({ error: "invalid_json" }, 400, origin); }
      const post = body?.post;
      const authorPhone = String(body?.authorPhone || "").replace(/\D/g, "").slice(0, 15);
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
      const claims = await verifyRequestToken(req);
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
      if (ADMIN_PHONES.has(phone) && (!existing.length || String(existing[0].data?.uid || "") !== String(claims.sub)))
        return json({ error: "admin_phone_reserved" }, 403, origin);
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