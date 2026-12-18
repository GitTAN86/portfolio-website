// The little of Firebase this site needs, over its REST API: one sign-in, two documents, file uploads.
// The key identifies the project and is public by design; the database rules decide who may write.
const KEY = 'AIzaSyAXSgYhpWa3KilyMDRp36d5Y_FLEce56CI', PROJECT = 'portfolio-6c69f', BUCKET = 'portfolio-6c69f.firebasestorage.app';
const docUrl = (id) => `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/content/${id}?key=${KEY}`;

async function ask(url, options) {
  const r = await fetch(url, options), data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error?.message || `The server answered ${r.status}.`), { status: r.status });
  return data;
}

// Content is stored as one JSON text. Documents: line (published), line_draft, line_previous.
export async function read(id, { token, signal } = {}) {
  try { return JSON.parse((await ask(docUrl(id), { signal, headers: token ? { Authorization: `Bearer ${token}` } : {} })).fields.json.stringValue); } catch (e) { if (e.status === 404) return null; throw e; }
}
export const write = (id, value, token) => ask(docUrl(id), {
  method: 'PATCH', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ fields: { json: { stringValue: JSON.stringify(value) }, updated: { timestampValue: new Date().toISOString() } } }),
});

export async function signIn(email, password) {
  const d = await ask(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }) });
  return d.refreshToken;
}
export async function freshToken(refreshToken) {
  return (await ask(`https://securetoken.googleapis.com/v1/token?key=${KEY}`, { method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken }) })).id_token;
}

export async function upload(blob, name, token) {
  const path = encodeURIComponent(`media/${Date.now()}_${name.replace(/[^\w.-]+/g, '-')}`), base = `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o`;
  const d = await ask(`${base}?uploadType=media&name=${path}`, { method: 'POST', headers: { Authorization: `Firebase ${token}`, 'Content-Type': blob.type }, body: blob });
  return `${base}/${path}?alt=media&token=${d.downloadTokens}`;
}
