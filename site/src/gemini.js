// Gemini client for the admin portal's AI features (auto-translate, Copilot).
//
// Google retires model versions regularly, so the model is not hard-coded:
// we ask the API which models this key may use and pick the best general
// text model, remember it, and if Google says it was retired we switch to
// the replacement it names and retry once.

const API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const MODEL_STORAGE_KEY = "gemini_model";

// Used only if the model list can't be fetched (named by Google in 2026 as
// the replacement for gemini-2.5-flash).
export const FALLBACK_MODEL = "gemini-3.5-flash-lite";

// Specialised variants that aren't meant for plain text generation.
const EXCLUDED = /(image|tts|audio|live|embed|vision|aqa|learnlm|robotics|computer-use|nano|gemma)/i;

const familyRank = (name) => {
  if (/flash-lite/.test(name)) return 2;
  if (/flash/.test(name)) return 3;
  if (/pro/.test(name)) return 1;
  return 0;
};

const versionOf = (name) => {
  const match = name.match(/gemini-(\d+(?:\.\d+)?)/);
  return match ? parseFloat(match[1]) : 0;
};

const isPreview = (name) => /(preview|exp|experimental)/.test(name);

/**
 * Ranks the models a key can use and returns the best one for text work:
 * newest version first, stable before preview, Flash before Flash-Lite
 * before Pro (Flash is fast and on the free tier).
 */
export const pickBestModel = (models, exclude = []) => {
  const candidates = models
    .filter((model) => (model.supportedGenerationMethods || []).includes("generateContent"))
    .map((model) => model.name.replace(/^models\//, ""))
    .filter((name) => name.startsWith("gemini-") && !EXCLUDED.test(name) && !exclude.includes(name));

  candidates.sort(
    (a, b) =>
      versionOf(b) - versionOf(a) ||
      Number(isPreview(a)) - Number(isPreview(b)) ||
      familyRank(b) - familyRank(a) ||
      a.length - b.length
  );
  return candidates[0] || null;
};

/** Reads the replacement model out of a "no longer available … use models/X" error. */
export const suggestedModelFrom = (message = "") => {
  const match = message.match(/use\s+models\/([\w.-]+)/i);
  // A name ending a sentence picks up the full stop; drop it.
  return match ? match[1].replace(/\.+$/, "") : null;
};

const isRetiredModelError = (status, message = "") =>
  status === 404 || /no longer available|not found|is not supported|deprecated/i.test(message);

const errorMessageFrom = async (response) => {
  const fallback = `Gemini API error: HTTP ${response.status}`;
  const body = await response.text().catch(() => "");
  try {
    return JSON.parse(body).error?.message || fallback;
  } catch {
    return body ? `${fallback} — ${body.slice(0, 160)}` : fallback;
  }
};

const textFrom = (data) => {
  const parts = data.candidates?.[0]?.content?.parts || [];
  const text = parts.map((part) => part.text || "").join("").trim();
  if (text) return text;
  const blocked = data.promptFeedback?.blockReason || data.candidates?.[0]?.finishReason;
  throw new Error(blocked ? `Gemini returned no text (${blocked}).` : "Gemini returned no text.");
};

/** Lists the models this key can use. */
export const listModels = async (apiKey, fetchImpl = fetch) => {
  const response = await fetchImpl(`${API_BASE}/models?pageSize=1000`, {
    headers: { "x-goog-api-key": apiKey },
  });
  if (!response.ok) throw new Error(await errorMessageFrom(response));
  const data = await response.json();
  return data.models || [];
};

/** Finds the best model for this key, falling back to a known name. */
export const resolveModel = async (apiKey, { exclude = [], fetchImpl = fetch } = {}) => {
  try {
    return pickBestModel(await listModels(apiKey, fetchImpl), exclude) || FALLBACK_MODEL;
  } catch (error) {
    // A bad key fails here too; let generateContent report it clearly.
    if (/API key|PERMISSION|UNAUTHENTICATED|403|401/i.test(error.message)) throw error;
    return FALLBACK_MODEL;
  }
};

const storage = () => (typeof window !== "undefined" ? window.localStorage : null);

/**
 * Sends a prompt to Gemini and returns the reply text and the model used.
 * Remembers the working model in localStorage; recovers once from a
 * retired model by switching to Google's suggested or the next best one.
 */
export const generateText = async (apiKey, prompt, { fetchImpl = fetch } = {}) => {
  if (!apiKey) throw new Error("Gemini API key is missing.");

  let model = storage()?.getItem(MODEL_STORAGE_KEY) || (await resolveModel(apiKey, { fetchImpl }));
  const tried = [];

  for (let attempt = 0; attempt < 2; attempt++) {
    tried.push(model);
    const response = await fetchImpl(`${API_BASE}/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }] }),
    });

    if (response.ok) {
      storage()?.setItem(MODEL_STORAGE_KEY, model);
      return { text: textFrom(await response.json()), model };
    }

    const message = await errorMessageFrom(response);
    if (attempt === 0 && isRetiredModelError(response.status, message)) {
      storage()?.removeItem(MODEL_STORAGE_KEY);
      const suggested = suggestedModelFrom(message);
      model = suggested && !tried.includes(suggested)
        ? suggested
        : await resolveModel(apiKey, { exclude: tried, fetchImpl });
      continue;
    }
    throw new Error(message);
  }
  throw new Error(`No available Gemini model worked for this key (tried ${tried.join(", ")}).`);
};

/** Forgets the remembered model, e.g. when the key changes. */
export const forgetModel = () => storage()?.removeItem(MODEL_STORAGE_KEY);
