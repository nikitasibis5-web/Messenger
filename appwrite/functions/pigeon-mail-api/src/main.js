import { Client, TablesDB, Query, ID } from "node-appwrite";
import { argon2id, argon2Verify } from "hash-wasm";
import nodemailer from "nodemailer";
import { AccessToken } from "livekit-server-sdk";

const DB = "pigeon-mail-db";
const TABLE = { accounts:"accounts", users:"auth_users", messages:"messages", sync:"sync_items", otp:"email_otps", news:"news_posts" };
const ADMIN_PHONES = new Set(["79960712790", "79134760310"]);
const PROJECT_ID = process.env.APPWRITE_FUNCTION_PROJECT_ID || "";
const ENDPOINT = process.env.APPWRITE_FUNCTION_API_ENDPOINT || "https://tor.cloud.appwrite.io/v1";
const ALLOWED_ORIGINS = new Set([
  "https://nikitasibis5-web.github.io", "https://localhost", "capacitor://localhost",
  "http://localhost", "http://localhost:3000", "http://127.0.0.1:5500"
]);

const hex = (bytes) => [...bytes].map(x => x.toString(16).padStart(2,"0")).join("");
const b64url = (bytes) => Buffer.from(bytes).toString("base64url");
const unb64url = (s) => new Uint8Array(Buffer.from(s,"base64url"));
const digest = async (value) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))));
const parseJSON = (value, fallback={}) => { try { return typeof value==="string" ? JSON.parse(value) : (value ?? fallback); } catch { return fallback; } };
const cleanPhone = (value) => String(value||"").replace(/\D/g,"").slice(0,15);
const nowISO = () => new Date().toISOString();
const json = (data,status=200,origin="") => ({data,status,headers:{
  "Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",
  "Access-Control-Allow-Origin":origin || "https://nikitasibis5-web.github.io","Vary":"Origin"
}});

async function directoryKey(phone) {
  const clean=cleanPhone(phone); if(clean.length<10)return "";
  return "cf12:"+ (await digest("cf.salt.12|"+clean)).slice(0,40);
}
async function rowId(value) { return (await digest(String(value))).slice(0,36); }

function makeDb(req) {
  const key=req.headers["x-appwrite-key"] || req.headers["X-Appwrite-Key"] || "";
  if(!key || !PROJECT_ID || !ENDPOINT) throw new Error("appwrite_runtime_not_configured");
  const client=new Client().setEndpoint(ENDPOINT).setProject(PROJECT_ID).setKey(key);
  return new TablesDB(client);
}
const listRows = async (db,table,queries=[],limit=100) =>
  (await db.listRows({databaseId:DB,tableId:table,queries:[...queries,Query.limit(limit)]})).rows || [];
const createRow = (db,table,id,data) => db.createRow({databaseId:DB,tableId:table,rowId:id,data});
const updateRow = (db,table,id,data) => db.updateRow({databaseId:DB,tableId:table,rowId:id,data});
const deleteRow = (db,table,id) => db.deleteRow({databaseId:DB,tableId:table,rowId:id});
async function accountOwnedBy(db,uid,phone) {
  const key=await directoryKey(phone); if(!key || !uid)return false;
  const rows=await listRows(db,TABLE.accounts,[Query.equal("account_key",key)],1);
  return !!rows.length && String(parseJSON(rows[0].data).uid||"")===String(uid);
}
async function getUserByUid(db,uid) {
  const rows=await listRows(db,TABLE.users,[Query.equal("uid",String(uid))],1);
  return rows[0]||null;
}
async function getUserByEmail(db,email) {
  const rows=await listRows(db,TABLE.users,[Query.equal("email",email)],1);
  return rows[0]||null;
}
async function saveAccount(db,phone,data) {
  const key=await directoryKey(phone), id=await rowId(key);
  const rows=await listRows(db,TABLE.accounts,[Query.equal("account_key",key)],1);
  const payload={account_key:key,uid:String(data.uid||""),data:JSON.stringify(data),updated_at:nowISO()};
  if(rows.length) return updateRow(db,TABLE.accounts,rows[0].$id,payload);
  return createRow(db,TABLE.accounts,id,{...payload,created_at:nowISO()});
}
async function getAccount(db,phone) {
  const key=await directoryKey(phone);
  const rows=await listRows(db,TABLE.accounts,[Query.equal("account_key",key)],1);
  return rows[0] ? parseJSON(rows[0].data) : null;
}

function bytesToBase64Url(bytes) { return Buffer.from(bytes).toString("base64url"); }
async function signSession(uid,email) {
  const secret=process.env.AUTH_SECRET||""; if(secret.length<32)throw new Error("auth_not_configured");
  const now=Math.floor(Date.now()/1000);
  const payload=bytesToBase64Url(Buffer.from(JSON.stringify({sub:uid,email,iat:now,exp:now+2592000,iss:"pigeon-mail"})));
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const sig=new Uint8Array(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(payload)));
  return payload+"."+bytesToBase64Url(sig);
}
async function verifySession(token) {
  try {
    const secret=process.env.AUTH_SECRET||""; if(secret.length<32)return null;
    const parts=token.split("."); if(parts.length!==2)return null;
    const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
    if(!await crypto.subtle.verify("HMAC",key,unb64url(parts[1]),new TextEncoder().encode(parts[0])))return null;
    const claims=JSON.parse(Buffer.from(unb64url(parts[0])).toString("utf8"));
    if(claims.iss!=="pigeon-mail"||!claims.sub||!claims.exp||claims.exp<=Math.floor(Date.now()/1000))return null;
    return claims;
  } catch { return null; }
}
let jwksCache=null;
async function verifyFirebaseToken(token) {
  try {
    const parts=token.split("."); if(parts.length!==3)return null;
    const header=JSON.parse(Buffer.from(unb64url(parts[0])).toString("utf8"));
    const claims=JSON.parse(Buffer.from(unb64url(parts[1])).toString("utf8"));
    const now=Math.floor(Date.now()/1000);
    if(header.alg!=="RS256"||!header.kid||claims.aud!=="cybersengerr"||
      claims.iss!=="https://securetoken.google.com/cybersengerr"||!claims.sub||claims.exp<=now||claims.iat>now+60)return null;
    if(!jwksCache||jwksCache.expires<Date.now()){
      const r=await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
      if(!r.ok)return null; jwksCache={keys:(await r.json()).keys,expires:Date.now()+3000000};
    }
    const jwk=jwksCache.keys.find(k=>k.kid===header.kid); if(!jwk)return null;
    const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
    const ok=await crypto.subtle.verify({name:"RSASSA-PKCS1-v1_5"},key,unb64url(parts[2]),new TextEncoder().encode(parts[0]+"."+parts[1]));
    return ok?claims:null;
  } catch { return null; }
}
async function verifyRequestToken(req) {
  const auth=req.headers.authorization||"";
  if(!auth.startsWith("Bearer "))return null;
  const token=auth.slice(7);
  return await verifyFirebaseToken(token)||await verifySession(token);
}
function authReady(origin) {
  return (process.env.AUTH_SECRET||"").length>=32 ? null : json({error:"auth_not_configured"},503,origin);
}
async function otpHash(id,code) { return digest((process.env.AUTH_SECRET||"")+"|"+id+"|"+code); }
async function sendEmailCode(email,code) {
  const host=process.env.SMTP_HOST||"", user=process.env.SMTP_USER||"", pass=process.env.SMTP_PASS||"";
  const from=process.env.EMAIL_FROM||process.env.SMTP_USER||"";
  if(!host||!user||!pass||!from)throw new Error("email_not_configured");
  const port=Number(process.env.SMTP_PORT||465);
  const transport=nodemailer.createTransport({host,port,secure:port===465,auth:{user,pass},connectionTimeout:12000,greetingTimeout:12000,socketTimeout:15000});
  await transport.sendMail({from,to:email,subject:"Код подтверждения Pigeon Mail",text:"Твой код подтверждения Pigeon Mail: "+code+". Код действует 10 минут. Никому его не сообщай.",
    html:"<div style='font-family:Arial,sans-serif;max-width:460px;margin:auto;padding:24px;color:#182033'><h2>Pigeon Mail</h2><p>Твой код подтверждения:</p><div style='font-size:32px;font-weight:700;letter-spacing:8px;padding:18px;background:#eef0ff;border-radius:12px;text-align:center'>"+code+"</div><p>Код действует 10 минут. Никому его не сообщай.</p></div>"});
  await transport.close();
}
async function createChallenge(db,email,purpose,payload) {
  const recent=await listRows(db,TABLE.otp,[Query.equal("email",email),Query.greaterThan("created_at",new Date(Date.now()-600000).toISOString())],10);
  if(recent.length>=4)throw new Error("email_rate_limited");
  const id=crypto.randomUUID(), random=new Uint32Array(1); crypto.getRandomValues(random);
  const code=String(random[0]%1000000).padStart(6,"0"), code_hash=await otpHash(id,code);
  await createRow(db,TABLE.otp,id,{email,purpose,code_hash,payload:JSON.stringify(payload),attempts:0,
    expires_at:new Date(Date.now()+600000).toISOString(),created_at:nowISO()});
  try { await sendEmailCode(email,code); }
  catch(e) { await deleteRow(db,TABLE.otp,id).catch(()=>{}); throw e; }
  return id;
}
function errorResponse(e,origin) {
  const code=String(e?.message||"");
  if(code==="email_not_configured")return json({error:code},503,origin);
  if(code==="email_rate_limited")return json({error:code},429,origin);
  if(code==="auth_not_configured")return json({error:code},503,origin);
  console.error("Pigeon Mail Appwrite API error:",code.slice(0,120)||"internal_error");
  return json({error:"internal_error"},500,origin);
}
async function bodyJson(req) {
  if(req.bodyJson && typeof req.bodyJson==="object")return req.bodyJson;
  const raw=req.bodyRaw||req.body||"{}";
  return typeof raw==="string"?JSON.parse(raw):raw;
}
async function response(res,result) { return res.json(result.data,result.status,result.headers); }

export default async ({req,res,log,error}) => {
  const origin=req.headers.origin||"";
  if(origin&&!ALLOWED_ORIGINS.has(origin))return response(res,json({error:"origin_not_allowed"},403,origin));
  if(req.method==="OPTIONS")return response(res,json({},204,origin));
  const proxySecret=process.env.PROXY_SECRET||"";
  if(!proxySecret||req.headers["x-pigeon-proxy-secret"]!==proxySecret)
    return response(res,json({error:"proxy_forbidden"},403,origin));
  const path=(req.path||"/").replace(/\/+$/,"")||"/";
  let db;
  try { db=makeDb(req); } catch(e) { error("Appwrite function runtime context is incomplete."); return response(res,json({error:"appwrite_runtime_not_configured"},503,origin)); }

  try {
    if(path==="/"||path==="/health") {
      const tables=await db.listTables({databaseId:DB});
      return response(res,json({ok:true,service:"Pigeon Mail Appwrite API",database:DB,tableCount:(tables.tables||[]).length,tables:(tables.tables||[]).map(t=>t.$id)},200,origin));
    }

    if(path==="/_selftest"&&req.method==="GET") {
      const uid=crypto.randomUUID(), email="selftest-"+uid+"@example.invalid";
      const phone="7996"+String(crypto.getRandomValues(new Uint32Array(1))[0]).padStart(10,"0").slice(0,10);
      const accountKey="cf12:"+(await digest("selftest|"+uid)).slice(0,40);
      const ids={
        account:await rowId("selftest-account|"+uid), user:uid,
        message:await rowId("selftest-message|"+uid),
        sync:await rowId(uid+"|profile|selftest"),
        otp:crypto.randomUUID(), news:crypto.randomUUID()
      };
      const created=[];
      const cleanup=async()=>{for(const [table,id] of created.reverse())await deleteRow(db,table,id).catch(()=>{});};
      try {
        await createRow(db,TABLE.accounts,ids.account,{account_key:accountKey,uid,data:JSON.stringify({uid,phone,n:"Staging self-test"}),created_at:nowISO(),updated_at:nowISO()}); created.push([TABLE.accounts,ids.account]);
        const accountByUid=await listRows(db,TABLE.accounts,[Query.equal("uid",uid)],1);
        const accountByKey=await listRows(db,TABLE.accounts,[Query.equal("account_key",accountKey)],1);
        if(!accountByUid.length||!accountByKey.length)throw new Error("selftest_account_lookup_failed");

        await createRow(db,TABLE.users,ids.user,{uid,email,password_hash:"selftest-hash",phone,created_at:nowISO(),updated_at:nowISO()}); created.push([TABLE.users,ids.user]);
        if(!(await getUserByUid(db,uid))||!(await getUserByEmail(db,email)))throw new Error("selftest_user_lookup_failed");

        await createRow(db,TABLE.messages,ids.message,{sender_uid:uid,recipient_uid:uid,data:JSON.stringify({msgId:"selftest",kind:"text",text:"test"}),created_at:nowISO()}); created.push([TABLE.messages,ids.message]);
        if(!(await listRows(db,TABLE.messages,[Query.equal("recipient_uid",uid)],1)).length)throw new Error("selftest_message_lookup_failed");

        await createRow(db,TABLE.sync,ids.sync,{uid,item_type:"profile",item_id:"selftest",data:JSON.stringify({name:"test"}),updated_at:nowISO()}); created.push([TABLE.sync,ids.sync]);
        if(!(await listRows(db,TABLE.sync,[Query.equal("uid",uid)],1)).length)throw new Error("selftest_sync_lookup_failed");

        await createRow(db,TABLE.otp,ids.otp,{email,purpose:"selftest",code_hash:"test-hash",payload:JSON.stringify({ok:true}),attempts:0,expires_at:new Date(Date.now()+60000).toISOString(),created_at:nowISO()}); created.push([TABLE.otp,ids.otp]);
        if(!(await listRows(db,TABLE.otp,[Query.equal("email",email)],1)).length)throw new Error("selftest_otp_lookup_failed");

        await createRow(db,TABLE.news,ids.news,{data:JSON.stringify({id:ids.news,text:"selftest"}),created_at:nowISO()}); created.push([TABLE.news,ids.news]);
        if(!(await listRows(db,TABLE.news,[Query.equal("$id",ids.news)],1)).length)throw new Error("selftest_news_lookup_failed");

        const testPassword="PigeonMail-Argon2-SelfTest-2026";
        const hash=await argon2id({password:testPassword,salt:crypto.getRandomValues(new Uint8Array(16)),parallelism:1,iterations:1,memorySize:8192,hashLength:16,outputType:"encoded"});
        if(!await argon2Verify({password:testPassword,hash}))throw new Error("selftest_password_hash_failed");
        await cleanup();
        return response(res,json({ok:true,databaseRead:true,accounts:true,authUsers:true,messages:true,sync:true,emailOtps:true,news:true,cleanup:true,passwordHash:true},200,origin));
      } catch(e) { await cleanup(); throw e; }
    }

    if(path==="/api/auth/register/start"&&req.method==="POST") {
      const unavailable=authReady(origin); if(unavailable)return response(res,unavailable);
      const b=await bodyJson(req),email=String(b.email||"").trim().toLowerCase(),password=String(b.password||"");
      const phone=cleanPhone(b.phone),name=String(b.name||"").trim().slice(0,80);
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return response(res,json({error:"invalid_email"},400,origin));
      if(password.length<6||password.length>200)return response(res,json({error:"weak_password"},400,origin));
      if(phone.length<10||name.length<2)return response(res,json({error:"invalid_profile"},400,origin));
      if(await getUserByEmail(db,email))return response(res,json({error:"email_already_in_use"},409,origin));
      const key=await directoryKey(phone);
      if((await listRows(db,TABLE.accounts,[Query.equal("account_key",key)],1)).length)return response(res,json({error:"account_already_exists"},409,origin));
      const passwordHash=await argon2id({password,salt:crypto.getRandomValues(new Uint8Array(16)),parallelism:1,iterations:3,memorySize:65536,hashLength:32,outputType:"encoded"});
      const challengeId=await createChallenge(db,email,"register",{phone,name,passwordHash});
      return response(res,json({ok:true,challengeId,expiresIn:600},200,origin));
    }

    if(path==="/api/auth/login/start"&&req.method==="POST") {
      const unavailable=authReady(origin); if(unavailable)return response(res,unavailable);
      const b=await bodyJson(req),email=String(b.email||"").trim().toLowerCase(),password=String(b.password||""),phone=cleanPhone(b.phone);
      if(phone.length<10||phone.length>15)return response(res,json({error:"invalid_profile"},400,origin));
      const user=await getUserByEmail(db,email);
      if(!user)return response(res,json({error:"account_not_found"},404,origin));
      if(!(await argon2Verify({password,hash:user.password_hash}))||cleanPhone(user.phone)!==phone)return response(res,json({error:"invalid_credentials"},401,origin));
      const challengeId=await createChallenge(db,email,"login",{uid:String(user.uid)});
      return response(res,json({ok:true,challengeId,expiresIn:600},200,origin));
    }

    if((path==="/api/auth/legacy/start"||path==="/api/auth/migrate")&&req.method==="POST") {
      const unavailable=authReady(origin); if(unavailable)return response(res,unavailable);
      const auth=req.headers.authorization||"",firebase=auth.startsWith("Bearer ")?await verifyFirebaseToken(auth.slice(7)):null;
      if(!firebase?.sub||!firebase?.email)return response(res,json({error:"legacy_auth_required"},401,origin));
      const b=await bodyJson(req),email=String(b.email||"").trim().toLowerCase(),password=String(b.password||"");
      const phone=cleanPhone(b.phone),name=String(b.name||"Пользователь").trim().slice(0,80)||"Пользователь";
      if(email!==String(firebase.email).toLowerCase()||password.length<6||password.length>200||phone.length<10)return response(res,json({error:"invalid_migration_data"},400,origin));
      const key=await directoryKey(phone),existingRows=await listRows(db,TABLE.accounts,[Query.equal("account_key",key)],1);
      if(existingRows.length&&String(parseJSON(existingRows[0].data).uid||"")!==String(firebase.sub))return response(res,json({error:"account_already_exists"},409,origin));
      const passwordHash=await argon2id({password,salt:crypto.getRandomValues(new Uint8Array(16)),parallelism:1,iterations:3,memorySize:65536,hashLength:32,outputType:"encoded"});
      if(path==="/api/auth/legacy/start") {
        const challengeId=await createChallenge(db,email,"legacy",{uid:String(firebase.sub),phone,name,passwordHash});
        return response(res,json({ok:true,challengeId,expiresIn:600},200,origin));
      }
      const linked=await getUserByEmail(db,email);
      if(linked&&linked.uid!==String(firebase.sub))return response(res,json({error:"account_link_conflict"},409,origin));
      const profile=existingRows.length?parseJSON(existingRows[0].data):{uid:String(firebase.sub),phone,n:name,b:"",xp:0,lv:1,th:"cyber",pendingVerification:false,ts:Date.now()};
      profile.uid=String(firebase.sub);profile.phone=phone;profile.n=name;
      const userData={uid:String(firebase.sub),email,password_hash:passwordHash,phone,updated_at:nowISO()};
      const current=await getUserByUid(db,String(firebase.sub));
      if(current)await updateRow(db,TABLE.users,current.$id,userData);
      else await createRow(db,TABLE.users,String(firebase.sub),{...userData,created_at:nowISO()});
      await saveAccount(db,phone,profile);
      const token=await signSession(String(firebase.sub),email);
      return response(res,json({token,user:{uid:String(firebase.sub),email,phone,name}},200,origin));
    }

    if(path==="/api/auth/verify-email-code"&&req.method==="POST") {
      const unavailable=authReady(origin); if(unavailable)return response(res,unavailable);
      const b=await bodyJson(req),id=String(b.challengeId||""),code=String(b.code||"").replace(/\D/g,"");
      if(!id||code.length!==6)return response(res,json({error:"invalid_code"},400,origin));
      const rows=await listRows(db,TABLE.otp,[Query.equal("$id",id)],1),row=rows[0];
      if(!row||new Date(row.expires_at).getTime()<=Date.now())return response(res,json({error:"code_expired"},410,origin));
      if(Number(row.attempts)>=5){await deleteRow(db,TABLE.otp,id);return response(res,json({error:"too_many_attempts"},429,origin));}
      if(await otpHash(id,code)!==String(row.code_hash)){await updateRow(db,TABLE.otp,id,{attempts:Number(row.attempts)+1});return response(res,json({error:"invalid_code"},401,origin));}
      const p=parseJSON(row.payload); await deleteRow(db,TABLE.otp,id);
      let uid="",phone="",name="";
      if(row.purpose==="register") {
        uid=crypto.randomUUID();phone=String(p.phone);name=String(p.name);
        if(await getUserByEmail(db,row.email))return response(res,json({error:"email_already_in_use"},409,origin));
        const profile={uid,phone,n:name,b:"",xp:0,lv:1,th:"cyber",pendingVerification:false,ts:Date.now()};
        await createRow(db,TABLE.users,uid,{uid,email:row.email,password_hash:p.passwordHash,phone,created_at:nowISO(),updated_at:nowISO()});
        await saveAccount(db,phone,profile);
      } else if(row.purpose==="login") {
        const user=await getUserByUid(db,String(p.uid));
        if(!user||user.email!==row.email)return response(res,json({error:"account_not_found"},404,origin));
        uid=String(user.uid);phone=String(user.phone);const profile=await getAccount(db,phone);name=String(profile?.n||"Пользователь");
      } else if(row.purpose==="legacy") {
        uid=String(p.uid);phone=String(p.phone);name=String(p.name);
        const user=await getUserByUid(db,uid);
        const userData={uid,email:row.email,password_hash:p.passwordHash,phone,updated_at:nowISO()};
        if(user)await updateRow(db,TABLE.users,user.$id,userData);
        else await createRow(db,TABLE.users,uid,{...userData,created_at:nowISO()});
        const profile=await getAccount(db,phone)||{uid,phone,n:name,b:"",xp:0,lv:1,th:"cyber",pendingVerification:false,ts:Date.now()};
        profile.uid=uid;profile.phone=phone;profile.n=name;await saveAccount(db,phone,profile);
      } else return response(res,json({error:"invalid_challenge"},400,origin));
      const token=await signSession(uid,String(row.email));
      return response(res,json({token,user:{uid,email:String(row.email),phone,name}},200,origin));
    }

    if(path==="/api/auth/me"&&req.method==="GET") {
      const claims=await verifyRequestToken(req);if(!claims?.sub)return response(res,json({error:"unauthorized"},401,origin));
      const user=await getUserByUid(db,String(claims.sub));if(!user)return response(res,json({error:"session_not_found"},401,origin));
      const profile=await getAccount(db,user.phone);
      return response(res,json({user:{uid:user.uid,email:user.email,phone:user.phone,name:String(profile?.n||"Пользователь")}},200,origin));
    }

    if(path==="/api/admin/me"&&req.method==="GET") {
      const claims=await verifyRequestToken(req);if(!claims?.sub)return response(res,json({error:"unauthorized"},401,origin));
      const user=await getUserByUid(db,String(claims.sub));if(!user)return response(res,json({error:"session_not_found"},401,origin));
      const phone=cleanPhone(user.phone);
      if(!ADMIN_PHONES.has(phone)||!(await accountOwnedBy(db,String(claims.sub),phone)))return response(res,json({error:"forbidden"},403,origin));
      return response(res,json({isAdmin:true,role:"admin",phone},200,origin));
    }

    if(path==="/api/calls/livekit-token"&&req.method==="POST") {
      const claims=await verifyRequestToken(req);if(!claims?.sub)return response(res,json({error:"unauthorized"},401,origin));
      const apiKey=process.env.LIVEKIT_API_KEY||"",apiSecret=process.env.LIVEKIT_API_SECRET||"";
      const serverUrl=process.env.LIVEKIT_URL||"wss://sibkuty-zgcij8vn.livekit.cloud";
      if(!apiKey||!apiSecret)return response(res,json({error:"livekit_not_configured"},503,origin));
      const b=await bodyJson(req),peerUid=String(b.peerUid||"").slice(0,128),callType=b.callType==="video"?"video":"audio";
      if(!peerUid||peerUid===String(claims.sub))return response(res,json({error:"invalid_peer"},400,origin));
      const users=await listRows(db,TABLE.users,[Query.equal("uid",[String(claims.sub),peerUid])],2);
      if(users.length!==2)return response(res,json({error:"participant_not_found"},404,origin));
      const pair=users.map(u=>String(u.uid)).sort().join(":");
      const roomName="pm-"+(await digest("pigeon-livekit-v1|"+pair)).slice(0,40);
      const me=users.find(u=>String(u.uid)===String(claims.sub)),profile=await getAccount(db,me.phone);
      const token=new AccessToken(apiKey,apiSecret,{identity:"u-"+String(claims.sub),name:String(profile?.n||"Пользователь").slice(0,80),ttl:"10m"});
      token.addGrant({roomJoin:true,room:roomName,canPublish:true,canSubscribe:true});
      return response(res,json({server_url:serverUrl,participant_token:await token.toJwt(),room_name:roomName,call_type:callType},201,origin));
    }

    if(path==="/api/sync"&&req.method==="GET") {
      const claims=await verifyRequestToken(req);if(!claims)return response(res,json({error:"unauthorized"},401,origin));
      const rows=await listRows(db,TABLE.sync,[Query.equal("uid",String(claims.sub)),Query.orderAsc("updated_at")],5000);
      return response(res,json({items:rows.map(r=>({type:r.item_type,id:r.item_id,data:parseJSON(r.data)}))},200,origin));
    }
    if(path==="/api/sync"&&req.method==="POST") {
      const claims=await verifyRequestToken(req);if(!claims)return response(res,json({error:"unauthorized"},401,origin));
      const b=await bodyJson(req);if(!Array.isArray(b.items)||b.items.length<1||b.items.length>20)return response(res,json({error:"invalid_sync_batch"},400,origin));
      let total=0;const allowed=new Set(["profile","chat","message","story"]);
      for(const item of b.items){if(!item||!allowed.has(item.type)||typeof item.id!=="string"||!item.id.length||item.id.length>256||!item.data||typeof item.data!=="object"||Array.isArray(item.data))return response(res,json({error:"invalid_sync_item"},400,origin));total+=Buffer.byteLength(JSON.stringify(item.data));if(total>12000000)return response(res,json({error:"sync_batch_too_large"},413,origin));}
      for(const item of b.items){
        const id=await rowId(String(claims.sub)+"|"+item.type+"|"+item.id),updated=Number(item.data._cfUpdatedAt||item.data.updatedAt||item.data.lastTs||item.data.ts)||Date.now();
        const prior=await listRows(db,TABLE.sync,[Query.equal("$id",id)],1);
        if(prior.length&&new Date(prior[0].updated_at).getTime()>updated)continue;
        const data={uid:String(claims.sub),item_type:item.type,item_id:item.id,data:JSON.stringify(item.data),updated_at:new Date(updated).toISOString()};
        if(prior.length)await updateRow(db,TABLE.sync,id,data);else await createRow(db,TABLE.sync,id,data);
      }
      return response(res,json({ok:true,saved:b.items.length},200,origin));
    }

    if(path==="/api/messages"&&req.method==="POST") {
      const claims=await verifyRequestToken(req);if(!claims)return response(res,json({error:"unauthorized"},401,origin));
      const b=await bodyJson(req),recipientUid=String(b.recipientUid||""),message=b.message;
      if(!recipientUid||recipientUid.length>128||!message||typeof message!=="object"||typeof message.msgId!=="string"||message.msgId.length>100||typeof message.kind!=="string"||!["text","image","audio","video","sticker","location","poll"].includes(message.kind))return response(res,json({error:"invalid_message"},400,origin));
      if(Buffer.byteLength(JSON.stringify(message))>2500000)return response(res,json({error:"message_too_large"},413,origin));
      const target=await listRows(db,TABLE.accounts,[Query.equal("uid",recipientUid)],1);
      if(!target.length)return response(res,json({error:"recipient_not_found"},404,origin));
      const senderPhone=cleanPhone(b.senderPhone);if(senderPhone.length<10)return response(res,json({error:"sender_phone_required"},400,origin));
      if(!(await accountOwnedBy(db,String(claims.sub),senderPhone)))return response(res,json({error:"sender_account_mismatch"},403,origin));
      const record={...message,senderPhone,senderName:String(b.senderName||"Пользователь").slice(0,80),senderUid:String(claims.sub)};
      const storageId=String(claims.sub)+":"+recipientUid+":"+message.msgId,id=await rowId(storageId);
      const prior=await listRows(db,TABLE.messages,[Query.equal("$id",id)],1);
      if(!prior.length)await createRow(db,TABLE.messages,id,{sender_uid:String(claims.sub),recipient_uid:recipientUid,data:JSON.stringify(record),created_at:nowISO()});
      return response(res,json({ok:true,id:storageId},201,origin));
    }
    if(path==="/api/messages/inbox"&&req.method==="GET") {
      const claims=await verifyRequestToken(req);if(!claims)return response(res,json({error:"unauthorized"},401,origin));
      const rows=await listRows(db,TABLE.messages,[Query.equal("recipient_uid",String(claims.sub)),Query.isNull("delivered_at"),Query.orderAsc("created_at")],100);
      return response(res,json({messages:rows.map(r=>({id:String(r.sender_uid)+":"+String(r.recipient_uid)+":"+String(parseJSON(r.data).msgId||""),...parseJSON(r.data)}))},200,origin));
    }
    if(path==="/api/messages/ack"&&req.method==="POST") {
      const claims=await verifyRequestToken(req);if(!claims)return response(res,json({error:"unauthorized"},401,origin));
      const b=await bodyJson(req),ids=Array.isArray(b.ids)?b.ids.filter(x=>typeof x==="string"&&x.length<=400).slice(0,100):[];
      let count=0;
      for(const storageId of ids){const id=await rowId(storageId),rows=await listRows(db,TABLE.messages,[Query.equal("$id",id),Query.equal("recipient_uid",String(claims.sub)),Query.isNull("delivered_at")],1);if(rows.length){await updateRow(db,TABLE.messages,id,{delivered_at:nowISO()});count++;}}
      return response(res,json({ok:true,acknowledged:count},200,origin));
    }

    if(path==="/api/news"&&req.method==="GET") {
      const rows=await listRows(db,TABLE.news,[Query.orderAsc("created_at")],500);
      return response(res,json({posts:rows.map(r=>parseJSON(r.data))},200,origin));
    }
    if(path==="/api/news"&&req.method==="POST") {
      const claims=await verifyRequestToken(req);if(!claims)return response(res,json({error:"unauthorized"},401,origin));
      const b=await bodyJson(req),post=b.post,authorPhone=cleanPhone(b.authorPhone);
      if(!ADMIN_PHONES.has(authorPhone)||!(await accountOwnedBy(db,String(claims.sub),authorPhone)))return response(res,json({error:"forbidden"},403,origin));
      if(!post||typeof post.id!=="string"||typeof post.text!=="string")return response(res,json({error:"invalid_post"},400,origin));
      if(Buffer.byteLength(JSON.stringify(post))>1000000)return response(res,json({error:"post_too_large"},413,origin));
      const id=await rowId(post.id),prior=await listRows(db,TABLE.news,[Query.equal("$id",id)],1),data={data:JSON.stringify(post)};
      if(prior.length)await updateRow(db,TABLE.news,id,data);else await createRow(db,TABLE.news,id,{...data,created_at:nowISO()});
      return response(res,json({ok:true,post},201,origin));
    }

    const prefix="/api/accounts/",key=path.startsWith(prefix)?path.slice(prefix.length):"";
    if(!key.startsWith("cf12:")||key.length!==45||![...key.slice(5)].every(ch=>"0123456789abcdef".includes(ch)))return response(res,json({error:"not_found"},404,origin));
    const accounts=await listRows(db,TABLE.accounts,[Query.equal("account_key",key)],1),account=accounts[0];
    if(req.method==="GET") {
      if(!account)return response(res,json({error:"account_not_found"},404,origin));
      const data=parseJSON(account.data);
      return response(res,json({key:account.account_key,data:{uid:String(data.uid||""),n:String(data.n||"").slice(0,80),b:String(data.b||"").slice(0,240),xp:Number(data.xp)||0,lv:Number(data.lv)||1,th:String(data.th||"cyber").slice(0,40),pendingVerification:!!data.pendingVerification}},200,origin));
    }
    if(req.method==="PUT") {
      const claims=await verifyRequestToken(req);if(!claims)return response(res,json({error:"unauthorized"},401,origin));
      const b=await bodyJson(req);if(!b||typeof b.data!=="object"||b.data===null||Array.isArray(b.data))return response(res,json({error:"data_object_required"},400,origin));
      const phone=cleanPhone(b.data.phone);if(!phone||await directoryKey(phone)!==key)return response(res,json({error:"account_phone_mismatch"},400,origin));
      if(String(b.data.uid||"")!==String(claims.sub))return response(res,json({error:"account_uid_mismatch"},403,origin));
      if(Buffer.byteLength(JSON.stringify(b.data))>50000)return response(res,json({error:"profile_too_large"},413,origin));
      const existingData=account?parseJSON(account.data):null;
      if(ADMIN_PHONES.has(phone)&&(!account||String(existingData.uid||"")!==String(claims.sub)))return response(res,json({error:"admin_phone_reserved"},403,origin));
      if(account&&existingData.uid&&existingData.uid!==claims.sub)return response(res,json({error:"phone_already_linked"},409,origin));
      const others=await listRows(db,TABLE.accounts,[Query.equal("uid",String(claims.sub))],2);
      if(others.some(r=>r.account_key!==key))return response(res,json({error:"uid_already_linked"},409,origin));
      await saveAccount(db,phone,b.data);
      return response(res,json({ok:true,key},200,origin));
    }
    return response(res,json({error:"method_not_allowed"},405,origin));
  } catch(e) {
    const code=String(e?.message||"");
    if(code==="email_not_configured"||code==="email_rate_limited"||code==="auth_not_configured")return response(res,errorResponse(e,origin));
    error("Pigeon Mail API request failed: "+(code.slice(0,120)||"internal_error"));
    return response(res,json({error:"internal_error"},500,origin));
  }
};
