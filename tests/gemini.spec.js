import { test, expect } from "@playwright/test";
import { pickBestModel, suggestedModelFrom, generateText } from "../src/lib/gemini.js";

// Unit tests for the admin portal's Gemini client, with a fake API.
test.describe.configure({ mode: "parallel" });

const model = (name, methods = ["generateContent"]) => ({ name: `models/${name}`, supportedGenerationMethods: methods });

const json = (status, body) => ({
  ok: status < 400,
  status,
  json: async () => body,
  text: async () => JSON.stringify(body),
});

const reply = (text) => json(200, { candidates: [{ content: { parts: [{ text }] } }] });

test("picks the newest stable Flash model for text", () => {
  const models = [
    model("gemini-2.5-flash"),
    model("gemini-3.5-pro"),
    model("gemini-3.5-flash-lite"),
    model("gemini-3.5-flash"),
    model("gemini-3.5-flash-preview-09"),
    model("gemini-3.5-flash-image"),
    model("gemini-3.5-flash-tts"),
    model("text-embedding-005", ["embedContent"]),
  ];
  expect(pickBestModel(models)).toBe("gemini-3.5-flash");
  expect(pickBestModel(models, ["gemini-3.5-flash"])).toBe("gemini-3.5-flash-lite");
  expect(pickBestModel([model("text-embedding-005", ["embedContent"])])).toBeNull();
});

test("reads Google's suggested replacement from a retirement error", () => {
  // The exact wording Google returned, and a variant ending the sentence on the name.
  const message =
    "This model models/gemini-2.5-flash is no longer available to new users. Please update your code to use models/gemini-3.5-flash-lite for the latest features and improvements.";
  const withDetail = "Please update your code to use models/gemini-3.5-flash-lite.";
  expect(suggestedModelFrom(message)).toBe("gemini-3.5-flash-lite");
  expect(suggestedModelFrom(withDetail)).toBe("gemini-3.5-flash-lite");
  expect(suggestedModelFrom("Some other error")).toBeNull();
});

test("discovers a model, sends the key in a header and returns the reply", async () => {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url, options });
    if (url.includes("/models?")) return json(200, { models: [model("gemini-3.5-flash")] });
    return reply("OK");
  };
  const result = await generateText("test-key", "Say OK", { fetchImpl });
  expect(result).toEqual({ text: "OK", model: "gemini-3.5-flash" });
  for (const call of calls) {
    expect(call.url).not.toContain("test-key");
    expect(call.options.headers["x-goog-api-key"]).toBe("test-key");
  }
});

test("switches to Google's suggested model when the chosen one is retired", async () => {
  const used = [];
  const fetchImpl = async (url) => {
    if (url.includes("/models?")) return json(200, { models: [model("gemini-2.5-flash")] });
    const name = url.match(/models\/([^:]+):/)[1];
    used.push(name);
    if (name === "gemini-2.5-flash") {
      return json(404, {
        error: { message: "This model models/gemini-2.5-flash is no longer available to new users. Please update your code to use models/gemini-3.5-flash-lite." },
      });
    }
    return reply("Translated");
  };
  const result = await generateText("k", "hi", { fetchImpl });
  expect(used).toEqual(["gemini-2.5-flash", "gemini-3.5-flash-lite"]);
  expect(result.model).toBe("gemini-3.5-flash-lite");
});

test("reports a bad key clearly instead of retrying", async () => {
  const fetchImpl = async () => json(400, { error: { message: "API key not valid. Please pass a valid API key." } });
  await expect(generateText("bad", "hi", { fetchImpl })).rejects.toThrow(/API key not valid/);
});
