// 🎓 गुलाल अकॅडमी — व्हिडिओ सर्व्हर (Cloudflare Worker + R2, मोफत मर्यादेत)
// POST /play      { lec, kind: 'v'|'n', token? }  → { url }  (सदस्यता तपासून ४ तासांची लिंक)
// GET  /f/<key>?e=&s=                             → व्हिडिओ / नोट्स (Range सह)
// POST /up/start { kind } • PUT /up/part?key&id&n • POST /up/done { key, id, parts } • POST /up/abort • POST /del { key }  ← फक्त admin
//
// गुप्त values (Worker secrets): SIGN_KEY, FIREBASE_SA. इतर vars: wrangler.toml
const CORS = {
  'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization,content-type,range',
  'Access-Control-Allow-Methods': 'GET,HEAD,POST,PUT,OPTIONS', 'Access-Control-Max-Age': '86400',
  'Access-Control-Expose-Headers': 'content-length,content-range,accept-ranges',
};
const LINK_SECS = 4 * 3600;
const MAX_UIDS = 2; // एक सदस्यता जास्तीत जास्त इतक्या गुलाल खात्यांवर
const KEY_RE = /^(v|n)\/[a-z0-9]{24}\.(mp4|pdf)$/;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
class Err extends Error { constructor(status, code) { super(code); this.status = status; } }

const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const hmacKey = (env) => {
  if (!env.SIGN_KEY) throw new Err(500, 'setup'); // गुप्त किल्ली नसेल तर लिंक देऊच नका
  return crypto.subtle.importKey('raw', enc.encode(env.SIGN_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
};
async function signed(env, origin, key) {
  const e = Math.floor(Date.now() / 1000) + LINK_SECS;
  return `${origin}/f/${key}?e=${e}&s=${b64u(await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(`${key}\n${e}`)))}`;
}
async function checkSig(env, key, e, s) {
  if (!/^\d+$/.test(e || '') || Number(e) < Date.now() / 1000) return false;
  try { return await crypto.subtle.verify('HMAC', await hmacKey(env), unb64(String(s).replace(/-/g, '+').replace(/_/g, '/')), enc.encode(`${key}\n${e}`)); } catch (x) { if (x instanceof Err) throw x; return false; }
}

// ---- Firebase: खाते, admin, लेक्चर यादी ----
const fsUrl = (env, p) => `${env.FIRESTORE || 'https://firestore.googleapis.com'}/v1/projects/${env.FIREBASE_PROJECT}/databases/(default)/documents/${p}`;
const bearer = (req) => (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
async function userOf(env, idToken) {
  if (!idToken) return null;
  const r = await fetch(`${env.IDTOOLKIT || 'https://identitytoolkit.googleapis.com'}/v1/accounts:lookup?key=${env.FIREBASE_API_KEY}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }),
  });
  if (!r.ok) return null;
  return (await r.json()).users?.[0]?.localId || null;
}
// admins/{uid} वाचण्याची परवानगी फक्त त्याच व्यक्तीला (firestore.rules) — म्हणून त्याचाच token वापरतो
async function isAdmin(env, uid, idToken) {
  if (!uid) return false;
  return (await fetch(fsUrl(env, `admins/${uid}`), { headers: { Authorization: `Bearer ${idToken}` } })).status === 200;
}
async function needAdmin(req, env) {
  const t = bearer(req); const uid = await userOf(env, t);
  if (!(await isAdmin(env, uid, t))) throw new Err(403, 'admin');
}
let list = { at: 0, items: {} };
async function lecture(env, id) {
  if (Date.now() - list.at > 60e3 || !list.items[id]) {
    const r = await fetch(fsUrl(env, 'academy/list'));
    if (!r.ok) throw new Err(503, 'list');
    const f = (await r.json()).fields?.items?.mapValue?.fields || {};
    const num = (v) => Number(v?.integerValue ?? v?.doubleValue ?? 0);
    list = { at: Date.now(), items: Object.fromEntries(Object.entries(f).map(([k, v]) => {
      const m = v.mapValue?.fields || {};
      return [k, { v: m.v?.stringValue || '', n: m.n?.stringValue || '', free: m.free?.booleanValue === true, pub: num(m.pub) }];
    })) };
  }
  return list.items[id];
}

// ---- प्रीमियम: आमंत्रणाचे मोफत दिवस किंवा Google Play सदस्यता ----
async function refPremium(env, uid) {
  const r = await fetch(fsUrl(env, `players/${uid}?mask.fieldPaths=premUntil`));
  if (!r.ok) return false;
  const v = (await r.json()).fields?.premUntil;
  return (v?.timestampValue ? Date.parse(v.timestampValue) : Number(v?.integerValue || 0)) > Date.now();
}
let gTok = { t: '', exp: 0 };
async function googleToken(env) {
  if (gTok.exp > Date.now() + 60e3) return gTok.t;
  if (!env.FIREBASE_SA) throw new Err(500, 'setup');
  const sa = JSON.parse(env.FIREBASE_SA); const now = Math.floor(Date.now() / 1000);
  const aud = env.OAUTH || 'https://oauth2.googleapis.com/token';
  const part = (o) => b64u(enc.encode(JSON.stringify(o)));
  const body = `${part({ alg: 'RS256', typ: 'JWT' })}.${part({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud, iat: now, exp: now + 3600 })}`;
  const k = await crypto.subtle.importKey('pkcs8', unb64(sa.private_key.replace(/-----[^-]+-----|\s/g, '')), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const jwt = `${body}.${b64u(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', k, enc.encode(body)))}`;
  const r = await fetch(aud, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }) });
  if (!r.ok) throw new Err(502, 'google-auth');
  const d = await r.json(); gTok = { t: d.access_token, exp: Date.now() + d.expires_in * 1000 };
  return gTok.t;
}
async function playPremium(env, uid, token) {
  if (typeof token !== 'string' || token.length < 20 || token.length > 1000) return false;
  const r = await fetch(`${env.PLAY_API || 'https://androidpublisher.googleapis.com'}/androidpublisher/v3/applications/${env.PACKAGE}/purchases/subscriptionsv2/tokens/${encodeURIComponent(token)}`, { headers: { Authorization: `Bearer ${await googleToken(env)}` } });
  if (r.status === 401 || r.status === 403) throw new Err(502, 'play-permission');
  if (r.status >= 500) throw new Err(503, 'play');
  if (!r.ok) return false;
  const s = await r.json();
  const okState = ['SUBSCRIPTION_STATE_ACTIVE', 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD', 'SUBSCRIPTION_STATE_CANCELED'].includes(s.subscriptionState);
  const products = env.PRODUCTS.split(',');
  if (!okState || !(s.lineItems || []).some((l) => products.includes(l.productId) && Date.parse(l.expiryTime) > Date.now())) return false;
  const k = `bind/${b64u(await crypto.subtle.digest('SHA-256', enc.encode(token)))}.json`;
  const o = await env.BUCKET.get(k); const uids = o ? await o.json() : [];
  if (uids.includes(uid)) return true;
  if (uids.length >= MAX_UIDS) throw new Err(403, 'shared');
  await env.BUCKET.put(k, JSON.stringify([...uids, uid]));
  return true;
}

async function play(req, env, origin) {
  const { lec, kind, token } = await req.json().catch(() => ({}));
  const l = typeof lec === 'string' ? await lecture(env, lec) : null;
  const key = l && (kind === 'n' ? l.n : l.v);
  if (!key || !KEY_RE.test(key)) throw new Err(404, 'not-found');
  const live = l.pub <= Date.now();
  if (!(l.free && live)) {
    const t = bearer(req); const uid = await userOf(env, t);
    if (!uid) throw new Err(401, 'login');
    if (!(await isAdmin(env, uid, t))) {
      if (!live) throw new Err(404, 'not-found');
      if (!(await refPremium(env, uid)) && !(await playPremium(env, uid, token))) throw new Err(402, 'premium');
    }
  }
  return json({ url: await signed(env, origin, key) });
}

async function file(req, env, url) {
  const key = url.pathname.slice(3);
  if (!KEY_RE.test(key) || !(await checkSig(env, key, url.searchParams.get('e'), url.searchParams.get('s')))) throw new Err(403, 'link');
  const pdf = key.startsWith('n/');
  const h = new Headers({ ...CORS, 'Content-Type': pdf ? 'application/pdf' : 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' });
  const head = await env.BUCKET.head(key);
  if (!head) throw new Err(404, 'not-found');
  const size = head.size;
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('Range') || '');
  let from = 0; let to = size - 1; let status = 200;
  if (m && (m[1] || m[2])) {
    if (m[1]) { from = Number(m[1]); if (m[2]) to = Math.min(to, Number(m[2])); } else from = Math.max(0, size - Number(m[2]));
    if (from > to) { h.set('Content-Range', `bytes */${size}`); return new Response(null, { status: 416, headers: h }); }
    h.set('Content-Range', `bytes ${from}-${to}/${size}`); status = 206;
  }
  h.set('Content-Length', String(to - from + 1));
  if (req.method === 'HEAD') return new Response(null, { status, headers: h });
  const o = await env.BUCKET.get(key, { range: { offset: from, length: to - from + 1 } });
  if (!o) throw new Err(404, 'not-found');
  return new Response(o.body, { status, headers: h });
}

async function route(req, env) {
  const url = new URL(req.url); const p = url.pathname; const post = req.method === 'POST';
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (p === '/') return json({ ok: true, ready: !!(env.SIGN_KEY && env.FIREBASE_SA) });
  if (p.startsWith('/f/') && (req.method === 'GET' || req.method === 'HEAD')) return file(req, env, url);
  if (p === '/play' && post) return play(req, env, url.origin);
  if (!p.startsWith('/up/') && p !== '/del') throw new Err(404, 'not-found');

  await needAdmin(req, env);
  const q = url.searchParams;
  if (p === '/up/part' && req.method === 'PUT') {
    const n = Number(q.get('n'));
    if (!KEY_RE.test(q.get('key')) || !(n >= 1 && n <= 1000)) throw new Err(400, 'bad');
    return json({ n, etag: (await env.BUCKET.resumeMultipartUpload(q.get('key'), q.get('id')).uploadPart(n, req.body)).etag });
  }
  if (!post) throw new Err(405, 'method');
  const b = await req.json().catch(() => ({}));
  if (p === '/up/start') {
    const rnd = Array.from(crypto.getRandomValues(new Uint8Array(24)), (x) => 'abcdefghijklmnopqrstuvwxyz012345'[x & 31]).join('');
    const key = b.kind === 'n' ? `n/${rnd}.pdf` : `v/${rnd}.mp4`;
    return json({ key, id: (await env.BUCKET.createMultipartUpload(key)).uploadId });
  }
  if (!KEY_RE.test(b.key || '')) throw new Err(400, 'bad');
  if (p === '/up/done') {
    const o = await env.BUCKET.resumeMultipartUpload(b.key, b.id).complete(b.parts.map((x) => ({ partNumber: x.n, etag: x.etag })));
    return json({ key: b.key, size: o.size });
  }
  if (p === '/up/abort') { await env.BUCKET.resumeMultipartUpload(b.key, b.id).abort(); return json({ ok: true }); }
  if (p === '/del') { await env.BUCKET.delete(b.key); return json({ ok: true }); }
  throw new Err(404, 'not-found');
}
export default {
  async fetch(req, env) {
    try { return await route(req, env); } catch (e) {
      if (!(e instanceof Err)) console.error(e);
      return json({ error: e instanceof Err ? e.message : 'server' }, e.status || 500);
    }
  },
};
