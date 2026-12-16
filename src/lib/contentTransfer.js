// Import, export and "Translate all" for the admin's site content.
//
// Every text on the site is stored as a language map ({ en: "…", fa: "…" }).
// A content file carries some of those languages:
// - With English, it may change the structure (add or remove stops, skills,
//   projects); translations already present for matching items are kept
//   (stops and other items with an `id` match by id, the rest by position).
// - Without English, it only fills its languages into the existing
//   structure; nothing is added, removed or rearranged.
// Settings (themes, security, fonts) are never part of a content file.

export const CONTENT_FORMAT = "portfolio-content";
export const CONTENT_VERSION = 1;

export const CONTENT_KEYS = [
  "heroName",
  "heroTagline",
  "heroHeadline",
  "aboutText",
  "aboutSlides",
  "skills",
  "experience",
  "journey",
  "linkedin",
  "email",
  "whatsapp",
  "profileImage",
  "cvUrl",
];

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

// The site's languages. Only these count as text keys, so a field such as
// { id: "sap" } is never mistaken for a text ("id" is also Indonesian).
let knownLanguages = new Set(["en", "fa", "de", "ms", "es"]);

/** Tells the importer which language codes the site uses. */
export const setKnownLanguages = (codes) => {
  knownLanguages = new Set(["en", ...codes]);
};

// A language map: an object whose keys are all site languages and whose
// values are all strings. ({} counts: an empty text.)
export const isLanguageMap = (value) =>
  isObject(value) && Object.entries(value).every(([key, text]) => knownLanguages.has(key) && typeof text === "string");

// Language maps reduced to the given languages; everything else kept.
const pickLanguages = (value, languages) => {
  if (isLanguageMap(value)) return Object.fromEntries(Object.entries(value).filter(([code]) => languages.includes(code)));
  if (Array.isArray(value)) return value.map((item) => pickLanguages(item, languages));
  if (isObject(value)) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, pickLanguages(item, languages)]));
  return value;
};

/** The content of the admin form as a file, in the given languages. */
export function exportContent(state, languages) {
  const content = {};
  CONTENT_KEYS.forEach((key) => {
    if (state[key] !== undefined) content[key] = pickLanguages(structuredClone(state[key]), languages);
  });
  return { format: CONTENT_FORMAT, version: CONTENT_VERSION, languages: [...languages], exportedAt: new Date().toISOString(), content };
}

// Which languages a piece of content holds text in.
const languagesIn = (value, found = new Set()) => {
  if (isLanguageMap(value)) Object.keys(value).forEach((code) => found.add(code));
  else if (Array.isArray(value)) value.forEach((item) => languagesIn(item, found));
  else if (isObject(value)) Object.values(value).forEach((item) => languagesIn(item, found));
  return found;
};

/**
 * Reads a content file: our own format, or a plain object of content keys.
 * Throws with a message the admin can show when it is neither.
 */
export function parseContentFile(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("This file is not a valid JSON file.");
  }
  const content = isObject(data) && data.format === CONTENT_FORMAT && isObject(data.content) ? data.content : data;
  if (!isObject(content) || !CONTENT_KEYS.some((key) => key in content)) {
    throw new Error("This file has no site content in it (expected keys such as heroName, journey or skills).");
  }
  const languages = Array.isArray(data.languages) && data.languages.length ? data.languages : [...languagesIn(content)];
  return { content, languages };
}

// Finds the current item an imported list item belongs to.
const matchItem = (list, item, index) => {
  if (!Array.isArray(list)) return undefined;
  if (isObject(item) && typeof item.id === "string") return list.find((candidate) => isObject(candidate) && candidate.id === item.id);
  return list[index];
};

const merge = (current, incoming, languages, structural) => {
  if (incoming === undefined) return current;
  if (isLanguageMap(incoming) && (isLanguageMap(current) || current === undefined || current === null)) {
    const picked = pickLanguages(incoming, languages);
    let base = isLanguageMap(current) ? current : {};
    // New English makes the old translations of this text stale: they are
    // dropped, so Translate all fills them again.
    const english = typeof picked.en === "string" ? picked.en.trim() : null;
    if (english !== null && english !== String(base.en || "").trim()) base = {};
    return { ...base, ...picked };
  }
  if (Array.isArray(incoming)) {
    if (structural) return incoming.map((item, index) => merge(matchItem(current, item, index), item, languages, structural));
    if (!Array.isArray(current)) return current;
    return current.map((item, index) => {
      const partner = isObject(item) && typeof item.id === "string" ? incoming.find((candidate) => isObject(candidate) && candidate.id === item.id) : incoming[index];
      return merge(item, partner, languages, structural);
    });
  }
  if (isObject(incoming)) {
    if (!structural && !isObject(current)) return current;
    const base = isObject(current) ? current : {};
    const result = { ...base };
    Object.entries(incoming).forEach(([key, value]) => {
      if (!structural && !(key in base)) return;
      result[key] = merge(base[key], value, languages, structural);
    });
    return result;
  }
  // Plain values (links, icons, years, ids) change only with an English file.
  return structural ? incoming : current;
};

/**
 * The admin content with an imported file merged in, for the given
 * languages. With English the file may change the structure; without it,
 * only those languages' texts are filled in.
 */
export function importContent(state, incoming, languages) {
  const structural = languages.includes("en");
  const result = {};
  CONTENT_KEYS.forEach((key) => {
    if (incoming[key] === undefined) {
      if (state[key] !== undefined) result[key] = state[key];
      return;
    }
    result[key] = merge(structuredClone(state[key]), incoming[key], languages, structural);
  });
  return result;
}

/** Every English text in the content, with where it lives. */
export function collectTranslatable(state) {
  const items = [];
  const walk = (value, path) => {
    if (isLanguageMap(value)) {
      if (typeof value.en === "string" && value.en.trim()) items.push({ path, en: value.en, current: value });
      return;
    }
    if (Array.isArray(value)) value.forEach((item, index) => walk(item, [...path, index]));
    else if (isObject(value)) Object.entries(value).forEach(([key, item]) => walk(item, [...path, key]));
  };
  CONTENT_KEYS.forEach((key) => {
    if (state[key] !== undefined) walk(state[key], [key]);
  });
  return items.map((item, id) => ({ ...item, id }));
}

// A translation is missing when empty, or when it is only a copy of the
// English (the admin fills missing languages with the English text).
const isMissing = (map, code) => {
  const text = typeof map[code] === "string" ? map[code].trim() : "";
  return !text || (code !== "en" && text === String(map.en || "").trim());
};

const setAt = (root, path, update) => {
  if (path.length === 0) return update(root);
  const [key, ...rest] = path;
  const copy = Array.isArray(root) ? [...root] : { ...root };
  copy[key] = setAt(root[key], rest, update);
  return copy;
};

/**
 * Writes translations ({ itemId: { lang: text } }) into the content. Only
 * empty translations are filled unless `overwrite` is set.
 */
export function applyTranslations(state, items, translations, { overwrite = false } = {}) {
  let result = { ...state };
  Object.entries(translations).forEach(([id, byLanguage]) => {
    const item = items[Number(id)];
    if (!item || !isObject(byLanguage)) return;
    result = setAt(result, item.path, (map) => {
      const next = { ...map };
      Object.entries(byLanguage).forEach(([code, text]) => {
        if (typeof text !== "string" || !text.trim()) return;
        if (overwrite || isMissing(next, code)) next[code] = text;
      });
      return next;
    });
  });
  return result;
}

/**
 * Translates every English text into the target languages, in batches.
 * `translateBatch(batch, targets)` returns { itemId: { lang: text } } for a
 * batch of { id, en } items. Without `overwrite`, only texts missing in at
 * least one target language are sent. With `onBatchError`, a batch that
 * fails is reported and skipped; the finished ones are kept.
 */
export async function translateAll(state, targets, translateBatch, { overwrite = false, batchSize = 25, onProgress, onBatchError } = {}) {
  const items = collectTranslatable(state);
  const todo = items.filter((item) => overwrite || targets.some((code) => isMissing(item.current, code)));
  const translations = {};
  onProgress?.(0, todo.length);
  for (let start = 0; start < todo.length; start += batchSize) {
    const batch = todo.slice(start, start + batchSize).map(({ id, en }) => ({ id, en }));
    try {
      Object.assign(translations, (await translateBatch(batch, targets)) || {});
    } catch (error) {
      // With onBatchError, a failed batch is skipped and the rest go on.
      if (!onBatchError) throw error;
      onBatchError(error, batch);
    }
    onProgress?.(Math.min(start + batch.length, todo.length), todo.length);
  }
  return applyTranslations(state, items, translations, { overwrite });
}
