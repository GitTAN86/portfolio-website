"use client";

import { useRef, useState } from "react";
import { exportContent, importContent, parseContentFile, setKnownLanguages, translateAll } from "@/lib/contentTransfer";
import { buildBatchPrompt, parseBatchReply } from "@/lib/translateBatch";

const styles = {
  panel: { display: "grid", gap: "14px", padding: "16px", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.12)", background: "rgba(255,255,255,0.03)" },
  row: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px" },
  heading: { margin: 0, color: "white", fontSize: "1rem" },
  help: { margin: 0, color: "#a0a0a0", fontSize: "0.82rem" },
  button: { padding: "8px 14px", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.18)", background: "rgba(255,255,255,0.06)", color: "white", cursor: "pointer", fontSize: "0.88rem", display: "inline-flex", alignItems: "center", gap: "8px" },
  primary: { background: "var(--color-primary, #4285F4)", border: "1px solid transparent" },
  check: { display: "inline-flex", alignItems: "center", gap: "6px", color: "#ddd", fontSize: "0.85rem" },
  select: { padding: "7px 10px", borderRadius: "8px", background: "#14182a", color: "white", border: "1px solid rgba(255,255,255,0.18)" },
};

const download = (name, data) => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/**
 * Import, export and "Translate all" for the site content. Works on the
 * admin form only: nothing is saved until Save Draft, nothing goes live
 * until Publish.
 */
export default function ContentTransfer({ languages, knownLanguages, getState, applyState, callGemini, showToast }) {
  const codes = languages.map((language) => language.code);
  setKnownLanguages(knownLanguages?.length ? knownLanguages : codes);
  const fileRef = useRef(null);
  const [exportLangs, setExportLangs] = useState(codes);
  const [pending, setPending] = useState(null); // { name, content, languages, chosen }
  const [target, setTarget] = useState("all");
  const [overwrite, setOverwrite] = useState(false);
  const [progress, setProgress] = useState(null); // { done, total }

  const toggle = (list, code) => (list.includes(code) ? list.filter((item) => item !== code) : [...list, code]);
  const nameOf = (code) => languages.find((language) => language.code === code)?.name || code;

  const onExport = () => {
    if (exportLangs.length === 0) return showToast("Choose at least one language to export.", "error");
    const stamp = new Date().toISOString().slice(0, 10);
    download(`site-content-${exportLangs.join("-")}-${stamp}.json`, exportContent(getState(), exportLangs));
  };

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const { content, languages: found } = parseContentFile(await file.text());
      const usable = found.filter((code) => codes.includes(code));
      if (usable.length === 0) return showToast("This file has no text in the site's enabled languages.", "error");
      setPending({ name: file.name, content, languages: usable, chosen: usable });
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  const onApplyImport = () => {
    if (!pending || pending.chosen.length === 0) return;
    applyState(importContent(getState(), pending.content, pending.chosen));
    showToast(`Imported ${pending.chosen.map(nameOf).join(", ")}. Review it, then Save Draft.`, "success");
    setPending(null);
  };

  const onTranslateAll = async () => {
    const targets = (target === "all" ? codes.filter((code) => code !== "en") : [target]).map((code) => ({ code, name: nameOf(code) }));
    if (targets.length === 0) return showToast("No other languages are enabled.", "info");
    setProgress({ done: 0, total: 0 });
    let missed = 0;
    let lastError = "";
    try {
      const next = await translateAll(
        getState(),
        targets.map((language) => language.code),
        async (batch) => {
          const reply = await callGemini(buildBatchPrompt(batch, targets));
          return parseBatchReply(reply, batch.map((item) => item.id), targets.map((language) => language.code));
        },
        {
          overwrite,
          onProgress: (done, total) => setProgress({ done, total }),
          onBatchError: (error, batch) => {
            missed += batch.length;
            lastError = error.message;
          },
        }
      );
      applyState(next);
      const names = targets.map((language) => language.name).join(", ");
      if (missed) showToast(`Translated into ${names}, but ${missed} texts failed (${lastError}). Run it again to fill them.`, "error");
      else showToast(`Translated into ${names}. Review it, then Save Draft.`, "success");
    } catch (error) {
      console.warn("Translate all failed:", error);
      showToast(`Translate all stopped: ${error.message}`, "error");
    } finally {
      setProgress(null);
    }
  };

  const busy = progress !== null;

  return (
    <section style={styles.panel} aria-label="Content import, export and translation">
      <div style={{ display: "grid", gap: "6px" }}>
        <h4 style={styles.heading}>
          <i className="fa-solid fa-file-import" aria-hidden="true"></i> Import / export content
        </h4>
        <p style={styles.help}>
          A file with English can add or remove items (stops, skills, projects); a file with other languages only fills
          their text into what is already here. Nothing is saved until Save Draft, nothing goes live until Publish.
        </p>
        <div style={styles.row}>
          <button type="button" style={styles.button} onClick={() => fileRef.current?.click()} disabled={busy}>
            <i className="fa-solid fa-upload" aria-hidden="true"></i> Import content
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" style={{ display: "none" }} onChange={onFile} />
          <button type="button" style={styles.button} onClick={onExport} disabled={busy}>
            <i className="fa-solid fa-download" aria-hidden="true"></i> Export content
          </button>
          {codes.map((code) => (
            <label key={code} style={styles.check}>
              <input type="checkbox" checked={exportLangs.includes(code)} onChange={() => setExportLangs((list) => toggle(list, code))} />
              {nameOf(code)}
            </label>
          ))}
        </div>
        {pending && (
          <div style={{ ...styles.panel, background: "rgba(66,133,244,0.08)" }}>
            <p style={{ ...styles.help, color: "#ddd" }}>
              <strong>{pending.name}</strong>: choose the languages to import.
              {pending.chosen.includes("en") && " English is included, so items may be added or removed."}
            </p>
            <div style={styles.row}>
              {pending.languages.map((code) => (
                <label key={code} style={styles.check}>
                  <input
                    type="checkbox"
                    checked={pending.chosen.includes(code)}
                    onChange={() => setPending((current) => ({ ...current, chosen: toggle(current.chosen, code) }))}
                  />
                  {nameOf(code)}
                </label>
              ))}
              <button type="button" style={{ ...styles.button, ...styles.primary }} onClick={onApplyImport} disabled={pending.chosen.length === 0}>
                Apply import
              </button>
              <button type="button" style={styles.button} onClick={() => setPending(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      <div style={{ display: "grid", gap: "6px" }}>
        <h4 style={styles.heading}>
          <i className="fa-solid fa-language" aria-hidden="true"></i> Translate all
        </h4>
        <p style={styles.help}>
          Translates every English text on the site with Gemini (your API key from Settings), in batches. Only missing
          translations are filled unless you tick “Replace existing”.
        </p>
        <div style={styles.row}>
          <select value={target} onChange={(event) => setTarget(event.target.value)} style={styles.select} aria-label="Translate into" disabled={busy}>
            <option value="all">All enabled languages</option>
            {codes
              .filter((code) => code !== "en")
              .map((code) => (
                <option key={code} value={code}>
                  {nameOf(code)}
                </option>
              ))}
          </select>
          <label style={styles.check}>
            <input type="checkbox" checked={overwrite} onChange={(event) => setOverwrite(event.target.checked)} disabled={busy} />
            Replace existing translations
          </label>
          <button type="button" style={{ ...styles.button, ...styles.primary }} onClick={onTranslateAll} disabled={busy}>
            <i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i>
            {busy ? `Translating ${progress.done}/${progress.total || "…"}` : "Translate all fields"}
          </button>
        </div>
      </div>
    </section>
  );
}
