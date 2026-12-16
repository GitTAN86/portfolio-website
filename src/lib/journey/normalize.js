import { DEFAULT_JOURNEY } from "./defaults.js";

// Turns whatever the CMS holds (old data, half-filled stops, junk) into a
// complete Journey the page can render. Never throws.

const FALLBACK_LANGUAGES = ["en", "fa", "de", "ms", "es"];

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

export function pickText(value, locale) {
  if (typeof value === "string") return value;
  if (!isObject(value)) return "";
  const own = value[locale];
  if (typeof own === "string" && own.trim()) return own;
  return typeof value.en === "string" ? value.en : "";
}

/**
 * Like pickText, but also says which language the text is in: the page
 * language, or "en" when English stands in for a missing translation (so it
 * can be marked lang="en" dir="ltr" on a Persian page).
 */
export function pickTextWithLang(value, locale) {
  if (typeof value === "string") return { text: value, lang: locale };
  if (!isObject(value)) return { text: "", lang: locale };
  const own = value[locale];
  const english = typeof value.en === "string" ? value.en : "";
  // A copy of the English (the admin fills untranslated fields with it) is
  // English, not the page language.
  if (typeof own === "string" && own.trim() && (locale === "en" || own.trim() !== english.trim())) return { text: own, lang: locale };
  return { text: english, lang: "en" };
}

function languageCodes(languages) {
  const codes = Array.isArray(languages)
    ? languages.map((lang) => (typeof lang === "string" ? lang : lang?.code)).filter((code) => typeof code === "string" && code)
    : [];
  return codes.length ? codes : FALLBACK_LANGUAGES;
}

// A localised field: the CMS value wins per language when it has text,
// otherwise the default; every language key exists afterwards.
function localized(raw, fallback, codes) {
  const out = {};
  const rawObject = typeof raw === "string" ? { en: raw } : isObject(raw) ? raw : {};
  const fallbackObject = typeof fallback === "string" ? { en: fallback } : isObject(fallback) ? fallback : {};
  for (const code of codes) {
    const own = rawObject[code];
    const def = fallbackObject[code];
    out[code] = typeof own === "string" && own !== "" ? own : typeof def === "string" ? def : "";
  }
  return out;
}

// Links from the CMS: only http(s) addresses survive, anything else
// (javascript:, data:, typos) becomes "" so the page leaves the link out.
function link(raw, fallback) {
  const value = text(raw, fallback).trim();
  return /^https?:\/\//i.test(value) ? value : "";
}

function coordinate(raw, fallback, limit) {
  const number = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;
  if (typeof number === "number" && Number.isFinite(number) && Math.abs(number) <= limit) return number;
  return typeof fallback === "number" ? fallback : null;
}

const text = (value, fallback = "") => (typeof value === "string" ? value : typeof value === "number" ? String(value) : fallback);

function list(raw, fallback, mapItem) {
  const source = Array.isArray(raw) ? raw : Array.isArray(fallback) ? fallback : [];
  return source.map((item, index) => mapItem(item, Array.isArray(raw) ? undefined : fallback?.[index])).filter(Boolean);
}

function normalizeStop(raw, fallback, codes) {
  const base = fallback || {};
  const L = (key) => localized(raw[key], base[key], codes);
  return {
    id: text(raw.id, base.id),
    kind: text(raw.kind, base.kind || "work"),
    visible: raw.visible === undefined ? base.visible !== false : raw.visible !== false,
    place: L("place"),
    lat: coordinate(raw.lat, base.lat, 90),
    lng: coordinate(raw.lng, base.lng, 180),
    dates: L("dates"),
    title: L("title"),
    organisation: L("organisation"),
    summary: L("summary"),
    highlights: list(raw.highlights, base.highlights, (item, def) => localized(item, def, codes)),
    metrics: list(raw.metrics, base.metrics, (item, def) =>
      isObject(item) ? { label: localized(item.label, def?.label, codes), value: text(item.value, def?.value) } : null
    ),
    badges: list(raw.badges, base.badges, (item) =>
      isObject(item) && text(item.name) ? { name: text(item.name), year: text(item.year) } : null
    ),
    arcsTo: list(raw.arcsTo, base.arcsTo, (item) => {
      if (!isObject(item)) return null;
      const lat = coordinate(item.lat, null, 90);
      const lng = coordinate(item.lng, null, 180);
      return lat === null || lng === null ? null : { label: text(item.label), lat, lng };
    }),
  };
}

function normalizeStops(raw, defaults, codes) {
  const defaultsById = new Map(defaults.map((stop) => [stop.id, stop]));
  if (!Array.isArray(raw)) return defaults.map((stop) => normalizeStop({}, stop, codes));

  const seen = new Set();
  const stops = [];
  for (const item of raw) {
    if (!isObject(item) || typeof item.id !== "string" || !item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    stops.push(normalizeStop(item, defaultsById.get(item.id), codes));
  }
  // A partial CMS list still shows the rest of the default story after it.
  for (const stop of defaults) {
    if (!seen.has(stop.id)) stops.push(normalizeStop({}, stop, codes));
  }
  // Unknown stops were pushed in CMS order; move them after the defaults
  // only when the CMS listed no known stop, so a lone new stop goes last.
  if (!raw.some((item) => isObject(item) && defaultsById.has(item.id))) {
    const known = stops.filter((stop) => defaultsById.has(stop.id));
    const added = stops.filter((stop) => !defaultsById.has(stop.id));
    return [...known, ...added];
  }
  return stops;
}

function section(raw, fallback, mapItem) {
  const rawObject = isObject(raw) ? raw : {};
  return {
    visible: rawObject.visible === undefined ? fallback.visible !== false : rawObject.visible !== false,
    items: list(rawObject.items, fallback.items, mapItem),
  };
}

// The admin may store the journey as a JSON string (one Firestore field).
function parseJson(raw) {
  if (typeof raw !== "string") return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function normalizeJourney(raw, defaults = DEFAULT_JOURNEY, languages) {
  const codes = languageCodes(languages);
  const source = isObject(raw) ? raw : isObject(parseJson(raw)) ? parseJson(raw) : {};
  const intro = isObject(source.intro) ? source.intro : {};
  const passport = isObject(source.passport) ? source.passport : {};
  const passportDefaults = defaults.passport || {};
  try {
    return {
      enabled: source.enabled === undefined ? defaults.enabled !== false : source.enabled !== false,
      intro: {
        title: localized(intro.title, defaults.intro.title, codes),
        subtitle: localized(intro.subtitle, defaults.intro.subtitle, codes),
        cta: localized(intro.cta, defaults.intro.cta, codes),
      },
      passport: {
        surname: localized(passport.surname, passportDefaults.surname, codes),
        givenName: localized(passport.givenName, passportDefaults.givenName, codes),
        basedIn: localized(passport.basedIn, passportDefaults.basedIn, codes),
        nextDestination: localized(passport.nextDestination, passportDefaults.nextDestination, codes),
      },
      stops: normalizeStops(source.stops, defaults.stops, codes),
      certifications: list(source.certifications, defaults.certifications || [], (item, def) =>
        isObject(item) ? { name: localized(item.name, def?.name, codes), issuer: localized(item.issuer, def?.issuer, codes) } : null
      ),
      stamps: list(source.stamps, defaults.stamps, (item, def) =>
        isObject(item) ? { label: localized(item.label, def?.label, codes), icon: text(item.icon, def?.icon) } : null
      ),
      // The gate's reply-time sentence; empty by default.
      gate: { replyTime: localized(source.gate?.replyTime, defaults.gate?.replyTime, codes) },
      passes: list(source.passes, defaults.passes, (item, def) =>
        isObject(item)
          ? { label: localized(item.label, def?.label, codes), fileUrl: link(item.fileUrl), visible: item.visible !== false }
          : null
      ),
      awards: section(source.awards, defaults.awards, (item, def) =>
        isObject(item) ? { title: localized(item.title, def?.title, codes), year: text(item.year, def?.year) } : null
      ),
      projects: section(source.projects, defaults.projects, (item, def) =>
        isObject(item) && text(item.name, def?.name)
          ? {
              name: text(item.name, def?.name),
              url: link(item.url, def?.url),
              summary: localized(item.summary, def?.summary, codes),
              tags: Array.isArray(item.tags) ? item.tags.filter((tag) => typeof tag === "string") : def?.tags || [],
              // Optional board status ("Boarding soon"); empty means Live
              // with a link, or On request.
              status: localized(item.status, def?.status, codes),
            }
          : null
      ),
    };
  } catch {
    // Only reachable with broken defaults; the built-in story is the floor.
    return structuredClone(DEFAULT_JOURNEY);
  }
}

export function visibleStops(journey) {
  return (journey?.stops || []).filter((stop) => stop.visible !== false);
}

// ── List helpers for the admin editor (all return new arrays) ──────────

export function moveStop(stops, index, delta) {
  const target = index + delta;
  if (index < 0 || index >= stops.length || target < 0 || target >= stops.length) return stops.slice();
  const next = stops.slice();
  const [moved] = next.splice(index, 1);
  next.splice(target, 0, moved);
  return next;
}

export function addStop(stops, languages) {
  const taken = new Set(stops.map((stop) => stop.id));
  let number = stops.length + 1;
  while (taken.has(`stop-${number}`)) number += 1;
  const blank = normalizeStop({ id: `stop-${number}`, kind: "work", visible: true }, undefined, languageCodes(languages));
  return [...stops, blank];
}

export function removeStop(stops, id) {
  return stops.filter((stop) => stop.id !== id);
}
