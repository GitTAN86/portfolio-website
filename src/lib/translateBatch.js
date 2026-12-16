// One Gemini request translates a batch of site texts into several
// languages at once ("Translate all" in the admin).

/** The prompt for a batch of { id, en } texts and target { code, name } languages. */
export function buildBatchPrompt(batch, targets) {
  const languages = targets.map((language) => `${language.name} ("${language.code}")`).join(", ");
  const input = JSON.stringify(Object.fromEntries(batch.map((item) => [String(item.id), item.en])), null, 1);
  const example = targets.map((language) => `"${language.code}": "…"`).join(", ");
  return `You are an industry-expert technical localisation specialist and a native-speaker translator for a senior professional's portfolio website.
Translate each English text below into: ${languages}.

Rules:
1. Natural, professional localisation as a senior manager in each country would write it, not word for word.
2. Keep product names, company names, acronyms and widely used English tech terms as they are (SAP, KPI, SLA, Gemini, React, CI/CD, B2B, SaaS…).
3. Keep any HTML tags exactly as they are, and keep numbers, dates and symbols (→, %, +).
4. Keep each translation about as long as the English; no added explanations.
5. Answer ONLY with one JSON object, no markdown and no other text, in this shape:
{"<id>": {${example}}, …}
with one entry for every id below.

Texts (id → English):
${input}`;
}

/**
 * Reads Gemini's reply: the JSON object, even when wrapped in code fences or
 * text. Keeps only known ids and target languages with non-empty strings.
 */
export function parseBatchReply(reply, ids, codes) {
  const text = String(reply || "");
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  let data;
  try {
    data = JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new Error("Could not read the translation reply (no valid JSON).");
  }
  const allowed = new Set(ids.map(String));
  const result = {};
  Object.entries(data || {}).forEach(([id, byLanguage]) => {
    if (!allowed.has(id) || !byLanguage || typeof byLanguage !== "object") return;
    const kept = Object.fromEntries(
      Object.entries(byLanguage).filter(([code, value]) => codes.includes(code) && typeof value === "string" && value.trim())
    );
    if (Object.keys(kept).length) result[Number(id)] = kept;
  });
  return result;
}
