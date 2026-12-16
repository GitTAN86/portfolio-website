import { pickText } from "../journey/normalize.js";

// The travel-world documents (passport, and in later rounds the passport
// pages, board and gate) are built from the CMS data the site already has,
// so the owner never types the same fact twice.

const CODE_LENGTH = 44; // a real passport's machine-readable line (TD3)

const asText = (value, locale) => (typeof value === "string" ? value : pickText(value, locale)).trim();

// Uppercase Latin letters only, words joined by "<", groups by "<<".
// Digits and other characters are dropped.
const codeText = (text) => {
  const groups = text
    .split(/[·|,;/]+/)
    .map((group) =>
      group
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toUpperCase()
        .replace(/[^A-Z]+/g, "<")
        .replace(/^<+|<+$/g, "")
    )
    .filter(Boolean);
  return groups.join("<<");
};

// One code line: padded with "<" or cut to the fixed length.
const codeLine = (text) => text.padEnd(CODE_LENGTH, "<").slice(0, CODE_LENGTH);

// First word is the given name, the rest the surname ("نوش آبادی" keeps its
// space). Names that don't fit are set exactly in the admin.
const splitName = (fullName) => {
  const parts = fullName.split(/\s+/).filter(Boolean);
  if (parts.length < 2) return { givenName: parts[0] || "", surname: "" };
  return { givenName: parts[0], surname: parts.slice(1).join(" ") };
};

// Only the page language's own text (no English fallback).
// (A copy of the English, as the admin stores untranslated fields, is not
// the page language's own text.)
const own = (value, locale) => {
  if (!value || typeof value !== "object" || typeof value[locale] !== "string") return "";
  const text = value[locale].trim();
  return locale !== "en" && text === String(value.en || "").trim() ? "" : text;
};

/** The passport data page: names, occupation, places, photo, CV and code lines. */
export function passportFor(data = {}, locale = "en") {
  const journey = data.journey || {};
  const fields = journey.passport || {};
  // The name in the page language from whichever field has it, then English.
  const fullName =
    own(journey.intro?.title, locale) || own(data.heroName, locale) || asText(journey.intro?.title, locale) || asText(data.heroName, locale);
  const split = splitName(fullName);
  const surname = asText(fields.surname, locale) || split.surname;
  const givenName = asText(fields.givenName, locale) || split.givenName;
  const occupation = asText(journey.intro?.subtitle, locale) || asText(data.heroTagline, locale);

  // The code line is always in Latin letters, from the English fields.
  const latinName = asText(journey.intro?.title, "en") || asText(data.heroName, "en");
  const latin = splitName(latinName);
  const latinSurname = asText(fields.surname, "en") || latin.surname;
  const latinGiven = asText(fields.givenName, "en") || latin.givenName;
  const latinJob = asText(journey.intro?.subtitle, "en") || asText(data.heroTagline, "en");

  return {
    fullName,
    surname,
    givenName,
    occupation,
    basedIn: asText(fields.basedIn, locale),
    nextDestination: asText(fields.nextDestination, locale),
    photo: typeof data.profileImage === "string" ? data.profileImage : "",
    cvUrl: typeof data.cvUrl === "string" && data.cvUrl !== "#" ? data.cvUrl : "",
    code: [codeLine(`P<<${codeText(latinSurname)}<<${codeText(latinGiven)}`), codeLine(codeText(latinJob))],
  };
}

// ── Passport pages (About) and visas (Skills) ──────────────────────────

const firstPart = (value, locale) => asText(value, locale).split(" · ")[0].trim();

/** The travel record: one row per visible Journey stop after the intro. */
export function recordFor(data = {}, locale = "en") {
  const stops = (data.journey?.stops || []).filter((stop) => stop.visible !== false && stop.kind !== "intro");
  return stops.map((stop) => {
    const year = asText(stop.dates, "en").match(/\b(19|20)\d{2}\b/)?.[0] || null;
    const organisation = firstPart(stop.organisation, locale).split(",")[0].trim();
    return {
      id: stop.id,
      year: stop.kind === "next" ? null : year,
      upcoming: stop.kind === "next",
      place: firstPart(stop.place, locale),
      line: [asText(stop.title, locale), organisation].filter(Boolean).join(", "),
      // English standing in for a missing translation (read left to right).
      lineLang: locale !== "en" && !own(stop.title, locale) ? "en" : locale,
    };
  });
}

/** Visas: one per skill with a title. */
export function visasFor(data = {}, locale = "en") {
  return (Array.isArray(data.skills) ? data.skills : [])
    .map((skill) => ({ title: asText(skill?.title, locale), text: asText(skill?.description, locale) }))
    .filter((visa) => visa.title);
}

/** Entry stamps: the certifications list from the CMS. */
export function certificationsFor(data = {}, locale = "en") {
  return (data.journey?.certifications || [])
    .map((item) => ({ name: asText(item?.name, locale), issuer: asText(item?.issuer, locale) }))
    .filter((item) => item.name);
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decodeEntities = (text) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
    if (code[0] === "#") {
      const point = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(point) ? String.fromCodePoint(point) : match;
    }
    return ENTITIES[code.toLowerCase()] ?? match;
  });

/**
 * The About text is stored as HTML. It is shown as plain paragraphs: every
 * tag is dropped (scripts and styles with their content), so nothing in the
 * CMS text can run on the page.
 */
export function htmlToParagraphs(html) {
  if (typeof html !== "string" || !html.trim()) return [];
  return html
    .replace(/<(script|style|template|iframe|object)\b[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<\s*(br|\/p|\/div|\/li|\/h[1-6])\b[^>]*>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .split("\n")
    .map((line) => decodeEntities(line).replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

/** The holder pages: one per About slide (photo, title, paragraphs). */
export function holderPagesFor(data = {}, locale = "en") {
  return (Array.isArray(data.aboutSlides) ? data.aboutSlides : [])
    .map((slide) => ({
      image: typeof slide?.image === "string" ? slide.image : "",
      title: asText(slide?.title, locale),
      paragraphs: htmlToParagraphs(asText(slide?.text, locale)),
    }))
    .filter((page) => page.title || page.paragraphs.length);
}

// ── Departures board (Projects) and the gate (Contact) ─────────────────

const visibleItems = (part) => (part && part.visible !== false && Array.isArray(part.items) ? part.items : []);

/**
 * The departures board: one row per project and the awards as lounge
 * passes. Status: the CMS text if set, else Live (with the link) or On
 * request.
 */
export function boardFor(data = {}, locale = "en") {
  const journey = data.journey || {};
  const projects = visibleItems(journey.projects)
    .filter((project) => asText(project?.name, locale))
    .map((project) => {
      const custom = asText(project.status || "", locale);
      const url = typeof project.url === "string" ? project.url : "";
      const summary = asText(project.summary || "", locale);
      return {
        name: asText(project.name, locale),
        summary,
        // English shown in place of a missing translation is marked as such,
        // so it is read and laid out left to right.
        summaryLang: summary && locale !== "en" && !own(project.summary, locale) ? "en" : locale,
        tags: Array.isArray(project.tags) ? project.tags : [],
        url,
        status: custom ? { kind: "custom", text: custom } : { kind: url ? "live" : "request", text: "" },
      };
    });
  const awards = visibleItems(journey.awards)
    .map((award) => ({
      title: asText(award?.title || "", locale),
      titleLang: locale !== "en" && !own(award?.title, locale) ? "en" : locale,
      year: typeof award?.year === "string" ? award.year : "",
    }))
    .filter((award) => award.title);
  return { projects, awards };
}

/**
 * The departure gate: the gate number is the count of Journey stops, the
 * headline the last stop's title; check-in desks for the channels that are
 * set; boarding passes from the Journey's passes.
 */
export function gateFor(data = {}, locale = "en") {
  const journey = data.journey || {};
  const stops = (journey.stops || []).filter((stop) => stop.visible !== false && stop.kind !== "intro");
  const last = stops[stops.length - 1];
  const passport = passportFor(data, locale);
  const field = (value) => (typeof value === "string" ? value.trim() : "");
  const desks = [];
  const linkedin = field(data.linkedin);
  if (/^https?:\/\//i.test(linkedin)) desks.push({ kind: "linkedin", href: linkedin });
  const email = field(data.email);
  if (email.includes("@")) desks.push({ kind: "email", href: `mailto:${email}` });
  const whatsapp = field(data.whatsapp).replace(/\D/g, "");
  if (whatsapp) desks.push({ kind: "whatsapp", href: `https://wa.me/${whatsapp}` });
  return {
    number: stops.length,
    headline: last ? asText(last.title, locale) : "",
    headlineLang: last && locale !== "en" && !own(last.title, locale) ? "en" : locale,
    replyTime: asText(journey.gate?.replyTime || "", locale),
    desks,
    passes: Array.isArray(journey.passes) ? journey.passes : [],
    cvUrl: passport.cvUrl,
    from: passport.basedIn,
    to: passport.nextDestination,
    passenger: [passport.givenName, passport.surname].filter(Boolean).join(" "),
  };
}
