import { test, expect } from "@playwright/test";
import { normalizeJourney } from "../src/lib/journey/normalize.js";
import { passportFor } from "../src/lib/travel/toTravelWorld.js";

// The travel-world documents are built from the CMS data the site already
// has; nothing is typed twice. No browser needed.
test.describe.configure({ mode: "parallel" });

const data = (overrides = {}) => ({
  heroName: { en: "Bahman Noushabadi", fa: "بهمن نوش آبادی" },
  heroTagline: { en: "Tech Leader" },
  profileImage: "/images/profile.jpg",
  cvUrl: "https://example.com/cv.pdf",
  journey: normalizeJourney(undefined),
  ...overrides,
});

test("passport splits the name into surname and given name", () => {
  const passport = passportFor(data(), "en");
  expect(passport.surname).toBe("Noushabadi");
  expect(passport.givenName).toBe("Bahman");
  expect(passport.fullName).toBe("Bahman Noushabadi");
});

test("a one-word name is the given name", () => {
  const journey = normalizeJourney({ intro: { title: { en: "Cher" } } });
  const passport = passportFor(data({ journey }), "en");
  expect(passport.givenName).toBe("Cher");
  expect(passport.surname).toBe("");
});

test("surname and given name set in the CMS win over the split", () => {
  const journey = normalizeJourney({ passport: { surname: { en: "Nous-Habadi" }, givenName: { en: "B." } } });
  const passport = passportFor(data({ journey }), "en");
  expect(passport.surname).toBe("Nous-Habadi");
  expect(passport.givenName).toBe("B.");
});

test("occupation comes from the journey intro, then the hero tagline", () => {
  expect(passportFor(data(), "en").occupation).toBe("AI Transformation Manager · Operations Leader · SAP");
  const journey = normalizeJourney({ intro: { subtitle: { en: "" } } });
  journey.intro.subtitle = { en: "" };
  expect(passportFor(data({ journey }), "en").occupation).toBe("Tech Leader");
});

test("based in and next destination have defaults and can be edited", () => {
  expect(passportFor(data(), "en")).toMatchObject({ basedIn: "Kuala Lumpur, Malaysia", nextDestination: "Europe" });
  const journey = normalizeJourney({ passport: { basedIn: { en: "Berlin, Germany" }, nextDestination: { en: "Munich" } } });
  expect(passportFor(data({ journey }), "en")).toMatchObject({ basedIn: "Berlin, Germany", nextDestination: "Munich" });
});

test("the code line uses only the Latin name and job title, 44 characters, no digits", () => {
  const [line1, line2] = passportFor(data(), "fa").code;
  expect(line1).toBe("P<<NOUSHABADI<<BAHMAN<<<<<<<<<<<<<<<<<<<<<<<");
  expect(line1).toHaveLength(44);
  expect(line2).toHaveLength(44);
  expect(line2.startsWith("AI<TRANSFORMATION<MANAGER<<OPERATIONS<LEADER")).toBe(true);
  expect(`${line1}${line2}`).not.toMatch(/\d/);
});

test("Persian shows the Persian name", () => {
  const journey = normalizeJourney({ intro: { title: { en: "Bahman Noushabadi", fa: "بهمن نوش آبادی" } } });
  const passport = passportFor(data({ journey }), "fa");
  expect(passport.fullName).toBe("بهمن نوش آبادی");
  expect(passport.surname).toBe("نوش آبادی");
});

test("missing data never gives undefined", () => {
  const passport = passportFor({}, "en");
  for (const key of ["surname", "givenName", "fullName", "occupation", "basedIn", "nextDestination", "photo", "cvUrl"]) {
    expect(typeof passport[key], key).toBe("string");
  }
  expect(passport.code).toHaveLength(2);
});

test("normalizeJourney keeps passport fields in every language", () => {
  const journey = normalizeJourney({ passport: { basedIn: { en: "Berlin" } } }, undefined, ["en", "fa"]);
  expect(journey.passport.basedIn).toEqual({ en: "Berlin", fa: "" });
  expect(normalizeJourney(undefined).passport.nextDestination.en).toBe("Europe");
});

test("the name uses the page language from whichever field has it", () => {
  // The journey intro has only English; the profile name has Persian.
  const passport = passportFor(data(), "fa");
  expect(passport.fullName).toBe("بهمن نوش آبادی");
  expect(passport.givenName).toBe("بهمن");
  expect(passport.surname).toBe("نوش آبادی");
  expect(passportFor(data(), "de").fullName).toBe("Bahman Noushabadi");
});
