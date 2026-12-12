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
const own = (value, locale) =>
  value && typeof value === "object" && typeof value[locale] === "string" ? value[locale].trim() : "";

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
