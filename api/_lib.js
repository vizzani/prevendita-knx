import crypto from 'node:crypto';
import { put, get, list } from '@vercel/blob';

const COOKIE = 'pk_sess';
const DAYS = 30;

function users() {
  // APP_USERS = "Matteo:password1;Pietro:password2"
  const out = {};
  for (const pair of (process.env.APP_USERS || '').split(';')) {
    const i = pair.indexOf(':');
    if (i > 0) out[pair.slice(0, i).trim()] = pair.slice(i + 1);
  }
  return out;
}
function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error('AUTH_SECRET mancante o troppo corto');
  return s;
}
const sign = (v) => crypto.createHmac('sha256', secret()).update(v).digest('base64url');
const safeEq = (a, b) => { const A = Buffer.from(a), B = Buffer.from(b); return A.length === B.length && crypto.timingSafeEqual(A, B); };

export function checkPassword(name, pwd) {
  const u = users();
  return Object.prototype.hasOwnProperty.call(u, name) && typeof pwd === 'string' && safeEq(u[name], pwd);
}
export function userNames() { return Object.keys(users()); }

export function setSession(res, name) {
  const exp = Date.now() + DAYS * 864e5;
  const val = Buffer.from(JSON.stringify({ n: name, e: exp })).toString('base64url');
  res.setHeader('Set-Cookie', `${COOKIE}=${val}.${sign(val)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${DAYS * 86400}`);
}
export function clearSession(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
}
export function currentUser(req) {
  const raw = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(COOKIE + '='));
  if (!raw) return null;
  const [val, sig] = raw.slice(COOKIE.length + 1).split('.');
  if (!val || !sig || !safeEq(sign(val), sig)) return null;
  try {
    const { n, e } = JSON.parse(Buffer.from(val, 'base64url').toString());
    if (Date.now() > e || !userNames().includes(n)) return null;
    return n;
  } catch { return null; }
}

/* storage: un file JSON privato per richiesta */
const PREFIX = 'richieste/';
const okCode = (c) => typeof c === 'string' && /^R-[0-9A-Za-z-]{6,40}$/.test(c);
export { okCode };

export async function readRec(codice) {
  const r = await get(PREFIX + codice + '.json', { access: 'private', useCache: false });
  if (!r || r.statusCode !== 200) return null;
  return JSON.parse(await new Response(r.stream).text());
}
export async function writeRec(rec) {
  await put(PREFIX + rec.codice + '.json', JSON.stringify(rec), {
    access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json',
  });
}
export async function listRecs() {
  const out = [];
  let cursor;
  do {
    const page = await list({ prefix: PREFIX, cursor, limit: 1000 });
    const recs = await Promise.all(page.blobs.map(async (b) => {
      const r = await get(b.pathname, { access: 'private', useCache: false });
      if (!r || r.statusCode !== 200) return null;
      try { return JSON.parse(await new Response(r.stream).text()); } catch { return null; }
    }));
    out.push(...recs.filter(Boolean));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out;
}
