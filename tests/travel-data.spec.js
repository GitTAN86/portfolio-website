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

// ── Round 6: the passport pages (About) and visas (Skills) ──────────────
import { recordFor, visasFor, certificationsFor, holderPagesFor, htmlToParagraphs } from "../src/lib/travel/toTravelWorld.js";

test("the travel record is built from the Journey stops", () => {
  const record = recordFor(data(), "en");
  expect(record.map((row) => row.place)).toEqual([
    "Chalus, Iran",
    "Iran → Kuala Lumpur",
    "Kuala Lumpur",
    "Kuala Lumpur",
    "Kuala Lumpur",
    "Kuala Lumpur",
    "Europe",
  ]);
  expect(record.map((row) => row.year)).toEqual(["2007", "2011", "2012", "2013", "2017", "2026", null]);
  expect(record[0].line).toBe("BSc Computer Science, Tabarestan University");
  expect(record[2].line).toBe("MSc Software Engineering, Asia Pacific University (APU)");
  expect(record.at(-1)).toMatchObject({ year: null, upcoming: true });
});

test("hidden stops stay out of the travel record", () => {
  const journey = normalizeJourney(undefined);
  journey.stops.find((stop) => stop.id === "move").visible = false;
  expect(recordFor(data({ journey }), "en")).toHaveLength(6);
});

test("visas come from the skills list", () => {
  const visas = visasFor({ skills: [{ title: { en: "Ops" }, description: { en: "KPIs" } }, { title: { en: "" } }] }, "en");
  expect(visas).toEqual([{ title: "Ops", text: "KPIs" }]);
});

test("certifications default to the two SAP ones and the MSc, and can be emptied", () => {
  expect(certificationsFor(data(), "en").map((item) => item.name)).toEqual([
    "Generative AI Developer",
    "ABAP Cloud",
    "Software Engineering · APU & Staffordshire",
  ]);
  expect(certificationsFor(data(), "en").map((item) => item.issuer)).toEqual(["SAP", "SAP", "MSc"]);
  const journey = normalizeJourney({ certifications: [] });
  expect(certificationsFor(data({ journey }), "en")).toEqual([]);
});

test("About HTML becomes plain paragraphs; nothing in it can run", () => {
  expect(htmlToParagraphs("<p>Hello &amp; welcome</p><p>Second<br>line</p>")).toEqual(["Hello & welcome", "Second", "line"]);
  const hostile = htmlToParagraphs('<p>Hi</p><img src=x onerror="alert(1)"><script>alert(2)</script><p>There</p>');
  expect(hostile).toEqual(["Hi", "There"]);
  expect(htmlToParagraphs("Plain text only")).toEqual(["Plain text only"]);
  expect(htmlToParagraphs(undefined)).toEqual([]);
});

test("holder pages come from the About slides", () => {
  const pages = holderPagesFor({ aboutSlides: [{ image: "/a.jpg", title: { en: "Me" }, text: { en: "<p>One</p><p>Two</p>" } }] }, "en");
  expect(pages).toEqual([{ image: "/a.jpg", title: "Me", paragraphs: ["One", "Two"] }]);
  expect(holderPagesFor({}, "en")).toEqual([]);
});
