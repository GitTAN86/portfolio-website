// The admin. Its form is drawn from the page's own content, so every word, figure, link and picture on the page can be edited here and nothing else.
import { LANGS, words, merge } from './lang/index.js';
import { read, write, signIn, freshToken, upload } from './cms.js';
import { generateText } from './gemini.js';

const $ = (s) => document.querySelector(s);
const PARTS = { hero: '1. Opening', chalus: '2. Chalus', move: '3. The move', study: '4. Work and study', account: '5. One account', cities: '6. Eight cities', building: '7. Building with AI', close: '8. Closing and footer', links: 'Links and CVs', nav: 'Menu', about: 'Name, search and sharing' };
const LABELS = {
  title: 'Heading', text: 'Text', fact: 'Small print', list: 'List', cv: 'CV button', contact: 'Contact button', km: 'Distance', unit: 'Unit', years: 'Years', year: 'Year', name: 'Name', role: 'Role', before: 'Before the number', after: 'After the number', from: 'Counts from', to: 'Counts to',
  caption: 'Caption', alt: 'Description for screen readers', steps: 'Step', approve: 'Approve button', approved: 'Approve button, once pressed', approveLabel: 'Label under the button', link: 'Link text', cvNote: 'Which CV the main button is (for screen readers)', cvOperations: 'Second CV button', email: 'Email', linkedin: 'LinkedIn', whatsapp: 'WhatsApp',
  footer: 'Copyright line', credits: 'Picture credits', skip: 'Skip link (keyboard)', label: 'Menu name (screen readers)', language: 'Word for "language"', description: 'Description in search results', jobTitle: 'Job title in search results', chapterverve: 'ChapterVerve', docforge: 'DocForge', certificates: 'Certifications',
  strands: 'Strand', names: 'Company', roles: 'Role', photos: 'Photo', results: 'Result', photo: 'Photo',
};
const LINKS = { cv: 'AI transformation CV (PDF)', cvOperations: 'Operations CV (PDF)', email: 'Email', linkedin: 'LinkedIn', whatsapp: 'WhatsApp', chapterverve: 'ChapterVerve' };
const FIXED = ['lang', 'url'];

let state, lang = 'en', dirty = false, session = sessionStorage.getItem('session'), idToken = null, tokenAt = 0;
const clone = (x) => JSON.parse(JSON.stringify(x));
const get = (tree, path) => path.reduce((t, k) => t?.[k], tree);
const set = (tree, path, v) => { get(tree, path.slice(0, -1))[path.at(-1)] = v; };
const fill = (saved) => ({ languages: saved?.languages || Object.keys(LANGS), content: Object.fromEntries(Object.keys(LANGS).map((l) => [l, clone(merge(words[l], saved?.content?.[l], true))])) });
const say = (text) => { $('#status').textContent = text; };
const touch = () => { dirty = true; say('Not saved yet'); };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(Boolean)); return e; };

async function token() {
  if (!idToken || Date.now() - tokenAt > 50 * 60e3) { idToken = await freshToken(session); tokenAt = Date.now(); }
  return idToken;
}
const explain = (e) => (e.status === 403 ? 'Firebase did not allow this. Check that this account may write to "content" in the database rules, and to "media" in the storage rules.' : /INVALID_|EMAIL_NOT_FOUND/.test(e.message) ? 'That email and password do not match.' : /TOKEN_EXPIRED|USER_DISABLED/.test(e.message) ? 'Your sign-in has ended. Open the admin in a new tab and sign in, then try again here.' : e.message === 'Failed to fetch' ? 'No connection. Your changes are still here; try again.' : e.message);
// Runs a task from a button: one at a time, and always says how it ended.
async function run(button, doing, task) {
  button.disabled = true; say(doing);
  try { say(await task()); } catch (e) { say(explain(e)); } finally { button.disabled = false; }
}

// ---- the form
function field(path) {
  const key = path.at(-1), name = path.findLast((k) => typeof k === 'string'), value = get(state.content[lang], path), isLink = path[0] === 'links';
  const label = (isLink ? LINKS : LABELS)[name] + (typeof key === 'number' ? ` ${name === 'title' ? 'line ' : ''}${key + 1}` : '');
  const id = path.join('-'), pdf = isLink && key.startsWith('cv');
  const number = typeof get(words[lang], path) === 'number';
  const type = number ? 'number' : isLink ? (key === 'email' ? 'email' : 'url') : 'text';
  const input = pdf ? el('a', { id, href: value.replace('./', '../'), target: '_blank', textContent: 'Open the current PDF' })
    : type === 'text' ? el('textarea', { id, rows: 1, value, dir: 'auto' }) : el('input', { id, type, value, required: true, min: 0, step: 1, ...(type === 'url' && { pattern: 'https?://.+' }) });
  if (!pdf) input.addEventListener('input', () => { set(state.content[lang], path, number ? Number(input.value) : input.value); touch(); });
  const english = lang !== 'en' && el('small', { textContent: `English: ${get(state.content.en, path)}`, lang: 'en' });
  const translate = lang === 'en' && type === 'text' && typeof get(words.de, path) === 'string' && value.trim() && el('button', { type: 'button', textContent: 'Translate', title: 'Write this text in the other languages' });
  if (translate) { translate.setAttribute('aria-label', `Translate: ${label}`); translate.addEventListener('click', () => run(translate, 'Translating…', () => translateText(path))); }
  return el('div', { className: 'field' }, el('div', { className: 'row' }, pdf ? el('span', { textContent: label }) : el('label', { htmlFor: id, textContent: label }), translate), input, english,
    pdf && file('Replace the PDF', 'application/pdf', async (f) => { if (f.type !== 'application/pdf') throw new Error('Please choose a PDF.'); set(state.content.en, path, await upload(f, f.name, await token())); }));
}
function file(text, accept, use) {
  const input = el('input', { type: 'file', accept });
  input.addEventListener('change', () => input.files[0] && run(input, 'Uploading…', async () => { await use(input.files[0]); touch(); draw(); return 'Uploaded. Save or publish to keep it.'; }));
  return el('label', {}, el('small', { textContent: text }), input);
}
// Cut to the shape the page expects and saved afresh, which also drops the place and time a phone stores in a photo.
async function picture(f, { width, height }) {
  const img = await createImageBitmap(f).catch(() => { throw new Error('This picture could not be read. Use a JPEG, PNG or WebP.'); });
  const k = Math.max(width / img.width, height / img.height), canvas = el('canvas', { width, height });
  canvas.getContext('2d').drawImage(img, (width - img.width * k) / 2, (height - img.height * k) / 2, img.width * k, img.height * k);
  const as = (type) => new Promise((done) => { canvas.toBlob(done, type, 0.85); });
  const webp = await as('image/webp'); // Safari cannot write WebP and hands back a PNG
  return webp.type === 'image/webp' ? webp : as('image/jpeg');
}
function photo(path) {
  const p = get(state.content.en, path);
  return el('div', { className: 'photo' }, el('img', { src: p.src.replace('./', '../'), alt: p.alt }),
    file(`Replace the photo. It is cropped from the middle to ${p.width} by ${p.height}.`, 'image/jpeg,image/png,image/webp', async (f) => {
      const blob = await picture(f, p); p.src = await upload(blob, `${f.name.replace(/\.\w+$/, '')}.${blob.type.split('/')[1]}`, await token()); if (p.phone) p.phone = '';
    }));
}
function fields(node, path) {
  if (path.at(-1) === 'list' && Array.isArray(node)) {
    const input = el('textarea', { id: path.join('-'), value: node.join('\n') });
    input.addEventListener('input', () => { set(state.content[lang], path, input.value.split('\n').map((s) => s.trim()).filter(Boolean)); touch(); });
    return [el('label', {}, 'One per line', input)];
  }
  return Object.keys(node).flatMap((k) => {
    const v = node[k], at = [...path, Array.isArray(node) ? +k : k];
    if (v === null || (path.length === 0 && FIXED.includes(k)) || ['src', 'phone', 'width', 'height'].includes(k)) return [];
    if (typeof v !== 'object') return [field(at)];
    if (Array.isArray(v) && v.some((x) => typeof x === 'string') && k !== 'list') return fields(v, at);
    if (Array.isArray(v) && k !== 'list') return v.map((x, i) => group(`${LABELS[k]} ${i + 1}`, x, [...at, i]));
    return [k === 'list' ? fields(v, at)[0] : group(LABELS[k], v, at)];
  });
}
const group = (title, node, path) => el('fieldset', {}, el('legend', { textContent: title }), lang === 'en' && node.src && photo(path), ...fields(node, path));

function draw() {
  const tree = state.content[lang], loose = Object.fromEntries(Object.entries(tree).filter(([, v]) => typeof v !== 'object'));
  const parts = Object.keys(PARTS).filter((k) => k === 'about' || tree[k]);
  $('#form').replaceChildren(...parts.map((k) => el('section', { id: k }, el('h2', { textContent: PARTS[k] }), ...(k === 'about' ? fields(loose, []) : fields(tree[k], [k])))));
  $('#index').replaceChildren(...[...parts.map((k) => [k, PARTS[k]]), ['settings', 'Settings']].map(([id, textContent]) => el('a', { href: `#${id}`, textContent })));
  $('#tabs').replaceChildren(...Object.keys(LANGS).map((l) => { const b = el('button', { type: 'button', textContent: LANGS[l].name, lang: l, onclick: () => { if (!$('#form').reportValidity()) return; lang = l; draw(); } }); b.setAttribute('aria-pressed', l === lang); return b; }));
  $('#languages').replaceChildren($('#languages legend'), ...Object.keys(LANGS).map((l) => el('label', { className: 'check' }, el('input', { type: 'checkbox', checked: state.languages.includes(l), disabled: l === 'en', onchange: (e) => { state.languages = Object.keys(LANGS).filter((x) => (x === l ? e.target.checked : state.languages.includes(x))); touch(); } }), el('span', { textContent: LANGS[l].name, lang: l }))));
}

async function translateText(path) {
  const key = $('#key').value.trim(), text = get(state.content.en, path), to = Object.keys(LANGS).filter((l) => l !== 'en');
  if (!key) { $('#key').focus(); throw new Error('Add your Gemini key in Settings first.'); }
  const { text: reply } = await generateText(key, `Translate this text from the personal portfolio page of Bahman Noushabadi. Languages: ${to.map((l) => `${LANGS[l].name} (${l})`).join(', ')}. Where is it used: ${path.join(' > ')}. Keep the length close to the original, the first person, every number and every company or product name. In Persian write Persian digits. Keep a space at the start or end if there is one. Add no claim that is not in the text. Reply with JSON only: an object with the keys ${to.join(', ')}.\n\nText: ${JSON.stringify(text)}`);
  const out = JSON.parse(reply.slice(reply.indexOf('{'), reply.lastIndexOf('}') + 1));
  if (!to.every((l) => typeof out[l] === 'string' && out[l])) throw new Error('The translation came back incomplete. Nothing was changed; try again.');
  to.forEach((l) => set(state.content[l], path, out[l])); touch();
  return 'Translated. Read it in each language before you publish.';
}

// ---- saving
const ready = () => { if ($('#form').reportValidity()) return true; say('Please correct the marked field first.'); return false; };
$('#save').addEventListener('click', (e) => ready() && run(e.target, 'Saving…', async () => { const sent = JSON.stringify(state); await write('line_draft', state, await token()); if (sent === JSON.stringify(state)) dirty = false; return 'Draft saved. The public site has not changed.'; }));
$('#publish').addEventListener('click', (e) => ready() && confirm('Put these changes on the public site now, in every language?') && run(e.target, 'Publishing…', async () => {
  const t = await token(), sent = JSON.stringify(state), before = await read('line', { token: t });
  if (before) await write('line_previous', before, t);
  await write('line', JSON.parse(sent), t); await write('line_draft', JSON.parse(sent), t);
  if (sent === JSON.stringify(state)) dirty = false;
  return 'Published. Visitors see it the next time they open the page.';
}));
$('#preview').addEventListener('click', () => { if (!ready()) return; localStorage.setItem('line-preview', JSON.stringify(state)); window.open(`../${lang === 'en' ? '' : `${lang}/`}?preview`, 'preview'); });
$('#restore').addEventListener('click', (e) => (!dirty || confirm('Replace your unsaved changes?')) && run(e.target, 'Loading…', async () => {
  const old = await read('line_previous', { token: await token() });
  if (!old) return 'There is no earlier version yet.';
  state = fill(old); dirty = true; draw(); return 'The previous version is loaded here. Publish to bring it back.';
}));
$('#key').value = localStorage.getItem('gemini_api_key') || '';
$('#key').addEventListener('change', (e) => localStorage.setItem('gemini_api_key', e.target.value.trim()));
addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });
$('#form').addEventListener('submit', (e) => e.preventDefault());

// ---- signing in
async function open() {
  const t = await token(), saved = await read('line_draft', { token: t }) || await read('line', { token: t });
  state = fill(saved); draw(); $('#sign-in').hidden = true; $('#editor').hidden = false;
  say(saved ? 'Your last draft is loaded.' : 'Nothing has been edited yet. These are the words on the page now.');
}
$('#sign-in').addEventListener('submit', async (e) => {
  e.preventDefault(); const button = e.target.querySelector('button'); button.disabled = true; $('#sign-in-error').textContent = '';
  try { session = await signIn(e.target.email.value, e.target.password.value); sessionStorage.setItem('session', session); idToken = null; await open(); e.target.reset(); } catch (err) { $('#sign-in-error').textContent = explain(err); }
  button.disabled = false;
});
$('#sign-out').addEventListener('click', () => { if (dirty && !confirm('Leave without saving your changes?')) return; dirty = false; sessionStorage.removeItem('session'); location.reload(); });
if (session) open().catch(() => { $('#sign-in').hidden = false; }); else $('#sign-in').hidden = false;
