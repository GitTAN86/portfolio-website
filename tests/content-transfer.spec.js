import { test, expect } from "@playwright/test";
import {
  CONTENT_KEYS,
  exportContent,
  importContent,
  parseContentFile,
  collectTranslatable,
  applyTranslations,
  translateAll,
} from "../src/lib/contentTransfer.js";

// The admin's content import/export and "Translate all": pure functions,
// no browser needed.
test.describe.configure({ mode: "parallel" });

const LANGS = ["en", "fa", "de", "ms", "es"];

const current = () => ({
  heroName: { en: "Bahman", fa: "بهمن", de: "" },
  linkedin: "https://linkedin.com/in/old",
  skills: [
    { title: { en: "Operations", fa: "عملیات" }, description: { en: "KPIs", fa: "" }, icon: "fa-solid fa-chart-line" },
    { title: { en: "AI", fa: "هوش مصنوعی" }, description: { en: "Agents" }, icon: "fa-solid fa-robot" },
  ],
  journey: {
    stops: [
      { id: "chalus", title: { en: "Chalus", fa: "چالوس" }, highlights: [{ en: "BSc", fa: "کارشناسی" }] },
      { id: "sap", title: { en: "SAP", fa: "اس‌اپی" }, highlights: [] },
    ],
  },
});

test("export holds only content, with a format tag and the languages", () => {
  const file = exportContent({ ...current(), themes: { x: 1 }, securitySettings: { a: 1 } }, LANGS);
  expect(file.format).toBe("portfolio-content");
  expect(file.version).toBe(1);
  expect(file.languages).toEqual(LANGS);
  expect(Object.keys(file.content).every((key) => CONTENT_KEYS.includes(key))).toBe(true);
  expect(file.content.themes).toBeUndefined();
  expect(file.content.heroName.fa).toBe("بهمن");
});

test("export of one language keeps the structure and only that language's text", () => {
  const file = exportContent(current(), ["fa"]);
  expect(file.languages).toEqual(["fa"]);
  expect(file.content.heroName).toEqual({ fa: "بهمن" });
  expect(file.content.skills[1].title).toEqual({ fa: "هوش مصنوعی" });
  expect(file.content.skills[1].icon).toBe("fa-solid fa-robot");
  expect(file.content.journey.stops[0].id).toBe("chalus");
});

test("parseContentFile accepts our format and plain content, and rejects anything else", () => {
  const ours = parseContentFile(JSON.stringify(exportContent(current(), LANGS)));
  expect(ours.content.heroName.en).toBe("Bahman");
  const plain = parseContentFile(JSON.stringify({ heroName: { en: "X" } }));
  expect(plain.content.heroName.en).toBe("X");
  expect(plain.languages).toContain("en");
  expect(() => parseContentFile("not json")).toThrow(/not a valid JSON/i);
  expect(() => parseContentFile(JSON.stringify({ hello: 1 }))).toThrow(/no site content/i);
});

test("a one-language import fills only that language and never changes the structure", () => {
  const incoming = {
    heroName: { fa: "بهمن نوش‌آبادی", en: "SHOULD NOT APPLY" },
    linkedin: "https://linkedin.com/in/new",
    skills: [{ description: { fa: "شاخص‌ها" } }],
    journey: { stops: [{ id: "sap", title: { fa: "یک حساب SAP" } }, { id: "new-stop", title: { fa: "تازه" } }] },
  };
  const result = importContent(current(), incoming, ["fa"]);
  expect(result.heroName).toEqual({ en: "Bahman", fa: "بهمن نوش‌آبادی", de: "" });
  expect(result.linkedin).toBe("https://linkedin.com/in/old");
  expect(result.skills).toHaveLength(2);
  expect(result.skills[0].description).toEqual({ en: "KPIs", fa: "شاخص‌ها" });
  expect(result.skills[0].title.fa).toBe("عملیات");
  expect(result.journey.stops.map((s) => s.id)).toEqual(["chalus", "sap"]);
  expect(result.journey.stops[1].title).toEqual({ en: "SAP", fa: "یک حساب SAP" });
});

test("an import with English can change the structure and keeps matching translations", () => {
  const incoming = {
    heroName: { en: "Bahman Noushabadi" },
    linkedin: "https://linkedin.com/in/new",
    skills: [{ title: { en: "Operations Management" }, description: { en: "KPIs and SLAs" }, icon: "fa-solid fa-gauge" }],
    journey: {
      stops: [
        { id: "sap", title: { en: "SAP" }, highlights: [] },
        { id: "europe", title: { en: "Europe" }, highlights: [] },
      ],
    },
  };
  const result = importContent(current(), incoming, ["en"]);
  // Changed English: its old translations are dropped (they would be stale).
  expect(result.heroName).toEqual({ en: "Bahman Noushabadi" });
  expect(result.skills[0].title).toEqual({ en: "Operations Management" });
  expect(result.linkedin).toBe("https://linkedin.com/in/new");
  expect(result.skills).toHaveLength(1);
  expect(result.skills[0].icon).toBe("fa-solid fa-gauge");
  expect(result.journey.stops.map((s) => s.id)).toEqual(["sap", "europe"]);
  // Unchanged English on a matching item: its translations are kept.
  expect(result.journey.stops[0].title).toEqual({ en: "SAP", fa: "اس‌اپی" });
  expect(result.journey.stops[1].title).toEqual({ en: "Europe" });
});

test("import ignores keys that are not site content", () => {
  const result = importContent(current(), { themes: { evil: true }, securitySettings: { captchaEnabled: false } }, ["en"]);
  expect(result.themes).toBeUndefined();
  expect(result.securitySettings).toBeUndefined();
});

test("collectTranslatable lists every English text with its path", () => {
  const items = collectTranslatable(current());
  const paths = items.map((item) => item.path.join("."));
  expect(paths).toContain("heroName");
  expect(paths).toContain("skills.0.description");
  expect(paths).toContain("journey.stops.0.highlights.0");
  expect(items.find((item) => item.path.join(".") === "skills.1.title").en).toBe("AI");
  expect(paths).not.toContain("linkedin");
});

test("applyTranslations fills missing text only, unless told to overwrite", () => {
  const items = collectTranslatable(current());
  const id = (p) => items.findIndex((item) => item.path.join(".") === p);
  const translations = { [id("heroName")]: { fa: "NEW", de: "Bahman DE" }, [id("skills.0.description")]: { fa: "شاخص" } };
  const filled = applyTranslations(current(), items, translations, { overwrite: false });
  expect(filled.heroName).toEqual({ en: "Bahman", fa: "بهمن", de: "Bahman DE" });
  expect(filled.skills[0].description.fa).toBe("شاخص");
  const replaced = applyTranslations(current(), items, translations, { overwrite: true });
  expect(replaced.heroName.fa).toBe("NEW");
});

test("translateAll batches the texts, asks only for missing ones, and reports progress", async () => {
  const calls = [];
  const progress = [];
  const fakeTranslate = async (batch, targets) => {
    calls.push({ size: batch.length, targets });
    return Object.fromEntries(batch.map((item) => [item.id, Object.fromEntries(targets.map((lang) => [lang, `${lang}:${item.en}`]))]));
  };
  const result = await translateAll(current(), ["de"], fakeTranslate, { batchSize: 3, onProgress: (done, total) => progress.push([done, total]) });
  expect(calls.every((call) => call.size <= 3)).toBe(true);
  expect(calls.every((call) => call.targets.join() === "de")).toBe(true);
  expect(result.heroName.de).toBe("de:Bahman");
  expect(result.journey.stops[0].highlights[0].de).toBe("de:BSc");
  expect(progress[progress.length - 1][0]).toBe(progress[progress.length - 1][1]);

  // Nothing left to do: no calls at all.
  calls.length = 0;
  await translateAll(result, ["de"], fakeTranslate, { batchSize: 3 });
  expect(calls).toHaveLength(0);
});

test("objects whose keys merely look like language codes are not texts", async () => {
  const { isLanguageMap, setKnownLanguages } = await import("../src/lib/contentTransfer.js");
  expect(isLanguageMap({ id: "sap" })).toBe(false);
  expect(isLanguageMap({ url: "https://x" })).toBe(false);
  expect(isLanguageMap({ en: "Hi", fa: "سلام" })).toBe(true);
  setKnownLanguages(["en", "fa", "id"]);
  expect(isLanguageMap({ id: "Halo", en: "Hi" })).toBe(true);
  setKnownLanguages(["en", "fa", "de", "ms", "es"]);
});

test("the batch prompt names the languages, keeps the localisation rules, and asks for JSON by id", async () => {
  const { buildBatchPrompt } = await import("../src/lib/translateBatch.js");
  const prompt = buildBatchPrompt(
    [{ id: 3, en: "Operations <strong>leader</strong>" }, { id: 7, en: "SAP Store" }],
    [{ code: "fa", name: "فارسی" }, { code: "de", name: "Deutsch" }]
  );
  expect(prompt).toContain('"fa"');
  expect(prompt).toContain('"de"');
  expect(prompt).toContain("HTML");
  expect(prompt).toContain('"3": "Operations <strong>leader</strong>"');
  expect(prompt).toMatch(/only.*JSON/i);
});

test("the batch reply is read even with code fences or text around it; unknown ids are dropped", async () => {
  const { parseBatchReply } = await import("../src/lib/translateBatch.js");
  const reply = 'Here you go:\n```json\n{"3": {"fa": "رهبر", "de": "Leiter"}, "99": {"fa": "x"}, "7": "bad"}\n```';
  expect(parseBatchReply(reply, [3, 7], ["fa", "de"])).toEqual({ 3: { fa: "رهبر", de: "Leiter" } });
  expect(() => parseBatchReply("no json here", [3], ["fa"])).toThrow(/could not read/i);
});

test("a failed batch is skipped and reported; finished batches are kept", async () => {
  let call = 0;
  const flaky = async (batch, targets) => {
    call += 1;
    if (call === 2) throw new Error("network");
    return Object.fromEntries(batch.map((item) => [item.id, Object.fromEntries(targets.map((lang) => [lang, `${lang}:${item.en}`]))]));
  };
  const errors = [];
  const result = await translateAll(current(), ["de"], flaky, { batchSize: 2, onBatchError: (error, batch) => errors.push([error.message, batch.length]) });
  expect(errors).toEqual([["network", 2]]);
  expect(result.heroName.de).toBe("de:Bahman");
});

test("a 'translation' that is just the English copy counts as missing", async () => {
  const state = { heroTagline: { en: "Tech leader", fa: "Tech leader", de: "Technischer Leiter" } };
  const asked = [];
  const fake = async (batch, targets) => {
    asked.push(...batch.map((item) => item.en));
    return Object.fromEntries(batch.map((item) => [item.id, Object.fromEntries(targets.map((lang) => [lang, `${lang}:${item.en}`]))]));
  };
  const result = await translateAll(state, ["fa", "de"], fake);
  expect(asked).toEqual(["Tech leader"]);
  expect(result.heroTagline.fa).toBe("fa:Tech leader");
  expect(result.heroTagline.de).toBe("Technischer Leiter");
});

test("when an import changes the English, that field's old translations are cleared", () => {
  const state = { heroTagline: { en: "Tech leader", fa: "رهبر فنی", de: "Technischer Leiter" }, heroName: { en: "Bahman", fa: "بهمن" } };
  const result = importContent(state, { heroTagline: { en: "AI Transformation Manager" }, heroName: { en: "Bahman" } }, ["en"]);
  expect(result.heroTagline).toEqual({ en: "AI Transformation Manager" });
  expect(result.heroName).toEqual({ en: "Bahman", fa: "بهمن" });
  // A file with both English and Persian sets both, and drops only the stale German.
  const both = importContent(state, { heroTagline: { en: "AI Manager", fa: "مدیر هوش مصنوعی" } }, ["en", "fa"]);
  expect(both.heroTagline).toEqual({ en: "AI Manager", fa: "مدیر هوش مصنوعی" });
});
