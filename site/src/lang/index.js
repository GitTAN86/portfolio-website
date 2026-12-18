// Languages, and how a page's content is put together: English, then its translation, with edits from /admin/ laid over each.
import en from '../content.js';
import de from './de.js';
import es from './es.js';
import ms from './ms.js';
import fa from './fa.js';

export const LANGS = { en: { name: 'English' }, de: { name: 'Deutsch' }, es: { name: 'Español' }, ms: { name: 'Bahasa Melayu' }, fa: { name: 'فارسی', dir: 'rtl' } };
export const words = { en, de, es, ms, fa };

// An emptied translation goes back to the one built in; an emptied English text stays empty.
export function merge(base, over, keepEmpty) {
  if (over === null || over === undefined || (over === '' && !keepEmpty)) return base;
  if (Array.isArray(over)) return over.map((v, i) => merge(base?.[i] ?? null, v, keepEmpty));
  if (typeof over !== 'object') return over;
  const out = { ...base };
  for (const k of Object.keys(over)) out[k] = merge(base?.[k], over[k], keepEmpty);
  return out;
}

export function contentFor(lang, edits) {
  const english = merge(en, edits?.content?.en, true);
  const c = lang === 'en' ? english : merge(merge(english, words[lang]), edits?.content?.[lang]);
  return { ...c, lang, languages: Object.keys(LANGS).filter((l) => l === 'en' || l === lang || !edits?.languages || edits.languages.includes(l)) };
}
