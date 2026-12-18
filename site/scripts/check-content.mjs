// node scripts/check-content.mjs : every translation covers the same texts as the others, keeps the figures, and edits lay over the right layer.
import assert from 'node:assert/strict';
import { words, contentFor } from '../src/lang/index.js';
import { body } from '../src/page.js';

const leaves = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? leaves(v, `${p}${k}.`) : [[p + k, v]]));
const { en, ...rest } = words, english = new Map(leaves(en)), keys = leaves(rest.de).map(([k]) => k);
const digits = (s) => (String(s).replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x6f0).match(/\d+/g) || []).sort().join();
for (const [lang, tree] of Object.entries(rest)) {
  assert.deepEqual(leaves(tree).map(([k]) => k), keys, `${lang} has other texts than de`);
  for (const [k, v] of leaves(tree)) { assert(english.has(k), `${lang} ${k} is not on the page`); if (v !== null && !/description|hero\.text|photos/.test(k)) assert.equal(digits(v), digits(english.get(k)), `${lang} ${k}: figures differ`); }
}
const edits = { languages: ['en', 'de'], content: { en: { hero: { text: '' }, cities: { results: [{ to: 96 }] }, building: { certificates: { list: ['A', 'B', 'C'] } } }, de: { move: { title: '' }, close: { text: '<b>x</b>' } } } };
const c = contentFor('de', edits);
assert.equal(c.cities.results[0].to, 96); assert.equal(c.cities.results[0].after, ' %'); assert.equal(c.building.certificates.list.length, 3);
assert.equal(c.move.title, words.de.move.title); assert.equal(contentFor('en', edits).hero.text, ''); assert.deepEqual(c.languages, ['en', 'de']);
assert(!body(c).includes('<b>')); assert(!body(contentFor('en', { content: { en: { links: { linkedin: 'javascript:alert(1)' } } } })).includes('javascript:'));
console.log('content checks passed');
