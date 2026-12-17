// ------------------------------------------------------------------
// כניסה עם סיסמה למורה: הפונקציה הזו רצה בנטליפיי.
// היא בודקת את הסיסמה, ואחר כך שומרת בגיטהאב בשם האתר,
// כך שהמורה לא צריך חשבון GitHub.
//
// בנטליפיי צריך להגדיר שני משתנים (Project configuration → Environment variables):
//   EDITOR_PASSWORD – הסיסמה של המורה
//   GITHUB_TOKEN    – מפתח גישה של GitHub עם הרשאת Contents: Read and write לרפו הזה בלבד
//
// הפונקציה מאפשרת לשנות רק את קבצי התוכן (content/*.json) ותמונות (images/),
// לא את הקוד של האתר.
// ------------------------------------------------------------------
import crypto from 'node:crypto';

const REPO = 'roeibigi/bagrut-site';
const BRANCH = 'main';
const SESSION_DAYS = 90;

const env = (k) => (globalThis.Netlify && Netlify.env.get(k)) || process.env[k];
const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b64u = (buf) => Buffer.from(buf).toString('base64url');

function hmac(key, text) { return crypto.createHmac('sha256', key).update(text).digest(); }
function same(a, b) {   // compare without leaking timing
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}
function sign(key, payload) {
  const body = b64u(JSON.stringify(payload));
  return body + '.' + b64u(hmac(key, body));
}
function verify(key, token) {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig) return false;
  const good = b64u(hmac(key, body));
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return false;
  try { return JSON.parse(Buffer.from(body, 'base64url').toString()).exp > Date.now(); } catch { return false; }
}

// which GitHub requests the editor may make, and nothing else
const REF = /^(\?ref=[\w.-]+)?$/;
const CONTENT_FILE = /^content\/[\w-]+\.json$/;
const IMAGE_FILE = /^images\/[\w.-]+\.(png|jpe?g|gif|webp|svg)$/i;
function allowed(method, path, data) {
  const [p, q = ''] = path.split(/(?=\?)/);
  const query = q ? q : '';
  if (method === 'GET') {
    if (!REF.test(query)) return false;
    return p === '/contents/content' || CONTENT_FILE.test(p.replace('/contents/', '')) && p.startsWith('/contents/') ||
      p === '/git/ref/heads/' + BRANCH || /^\/git\/commits\/[0-9a-f]{40}$/.test(p);
  }
  if (query) return false;
  if (method === 'PUT') return p.startsWith('/contents/') && IMAGE_FILE.test(p.slice(10)) && data && data.branch === BRANCH && !data.sha;
  if (method === 'POST' && p === '/git/trees') {
    return data && Array.isArray(data.tree) && data.tree.length > 0 &&
      data.tree.every((e) => e && CONTENT_FILE.test(e.path) && e.mode === '100644' && e.type === 'blob' && typeof e.content === 'string');
  }
  if (method === 'POST' && p === '/git/commits') return data && typeof data.tree === 'string' && Array.isArray(data.parents) && data.parents.length === 1;
  if (method === 'PATCH' && p === '/git/refs/heads/' + BRANCH) return data && typeof data.sha === 'string' && !data.force;
  return false;
}

export default async (req) => {
  const TOKEN = env('GITHUB_TOKEN'), PASSWORD = env('EDITOR_PASSWORD');
  if (!TOKEN || !PASSWORD) return json({ error: 'not-configured' }, 500);
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  let body;
  try { body = await req.json(); } catch { return json({ error: 'bad-request' }, 400); }

  // changing the password (or the token) signs everyone out
  const key = crypto.createHash('sha256').update(TOKEN + '|' + PASSWORD).digest();

  if (body.action === 'login') {
    if (!same(String(body.password || '').trim(), PASSWORD.trim())) {
      await sleep(1500);   // slows down guessing
      return json({ error: 'wrong-password' }, 401);
    }
    return json({ session: sign(key, { exp: Date.now() + SESSION_DAYS * 864e5 }) });
  }

  const session = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!verify(key, session)) return json({ error: 'session' }, 401);

  const method = String(body.method || 'GET').toUpperCase();
  const path = String(body.path || '');
  if (!allowed(method, path, body.data)) return json({ error: 'not-allowed' }, 403);

  const r = await fetch('https://api.github.com/repos/' + REPO + path, {
    method,
    headers: {
      Authorization: 'Bearer ' + TOKEN,
      Accept: body.raw ? 'application/vnd.github.raw' : 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'bagrut-site-editor',
      ...(body.data ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body.data ? JSON.stringify(body.data) : undefined,
  });
  const text = await r.text();
  // a bad GitHub token is a server setting problem, not "please log in again"
  const status = r.status === 401 || r.status === 403 ? 502 : r.status;
  return new Response(text, {
    status,
    headers: { 'content-type': body.raw ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
};

export const config = { path: '/api/editor' };
