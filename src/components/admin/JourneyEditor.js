"use client";

import { useState } from "react";
import { addStop, moveStop, removeStop } from "@/lib/journey/normalize";

// Admin editor for the journey (globe story). A controlled component:
// `value` is the normalised journey and `onChange` takes an updater, like a
// React state setter, so a slow Auto-Translate never overwrites newer edits.
// Text fields edit the admin's current language; ✨ fills the others.

const KINDS = [
  ["intro", "Intro"],
  ["study", "Study"],
  ["move", "Move / flight"],
  ["work", "Work"],
  ["ai", "AI / projects (shows skill stamps)"],
  ["next", "Next destination (shows CVs + postcard)"],
];

const styles = {
  card: { padding: "30px" },
  section: { display: "flex", flexDirection: "column", gap: "14px", padding: "18px", borderRadius: "12px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" },
  label: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", color: "#a0a0a0", fontSize: "0.85rem", marginBottom: "6px" },
  input: { width: "100%", padding: "10px", borderRadius: "6px", background: "rgba(0,0,0,0.2)", border: "1px solid rgba(255,255,255,0.1)", color: "white", font: "inherit" },
  help: { color: "#a0a0a0", fontSize: "0.8rem", margin: 0 },
  small: { padding: "6px 10px", borderRadius: "6px", border: "1px solid rgba(255,255,255,0.15)", background: "rgba(255,255,255,0.05)", color: "white", cursor: "pointer", fontSize: "0.8rem" },
  danger: { padding: "6px 10px", borderRadius: "6px", border: "1px solid rgba(234,67,53,0.3)", background: "rgba(234,67,53,0.1)", color: "#EA4335", cursor: "pointer", fontSize: "0.8rem" },
  translate: { padding: "1px 6px", fontSize: "0.65rem", borderRadius: "3px", background: "rgba(0,255,136,0.1)", border: "1px solid rgba(0,255,136,0.2)", color: "#00ff88", cursor: "pointer" },
  summary: { cursor: "pointer", color: "white", fontWeight: 700, display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" },
  row: { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" },
  heading: { color: "#FBBC05", margin: 0, fontSize: "1rem" },
};

const getIn = (object, path) => path.reduce((value, key) => (value == null ? value : value[key]), object);

const setIn = (object, [key, ...rest], value) => {
  const copy = Array.isArray(object) ? object.slice() : { ...object };
  copy[key] = rest.length ? setIn(object?.[key] ?? (typeof rest[0] === "number" ? [] : {}), rest, value) : value;
  return copy;
};

const emptyText = (languages) => Object.fromEntries(languages.map((code) => [code, ""]));

function Text({ ctx, path, label, multiline = false }) {
  const { value, update, locale, isRtl, onAutoTranslate, translatingField } = ctx;
  const current = getIn(value, path) || {};
  const key = `journey_${path.join("_")}`;
  const Input = multiline ? "textarea" : "input";
  return (
    <div>
      <label style={styles.label}>
        <span>{label}</span>
        {onAutoTranslate && (
          <button
            type="button"
            style={styles.translate}
            disabled={translatingField === key}
            onClick={() => onAutoTranslate(key, current.en || "", (updater) => update(path, updater))}
          >
            {translatingField === key ? "…" : "✨ Translate"}
          </button>
        )}
      </label>
      <Input
        type={multiline ? undefined : "text"}
        rows={multiline ? 3 : undefined}
        value={current[locale] || ""}
        dir={isRtl ? "rtl" : "ltr"}
        placeholder={locale !== "en" ? current.en || "" : ""}
        onChange={(event) => update([...path, locale], event.target.value)}
        style={styles.input}
      />
    </div>
  );
}

function Plain({ ctx, path, label, type = "text", placeholder }) {
  const { value, update } = ctx;
  return (
    <div>
      <label style={styles.label}>{label}</label>
      <input
        type={type}
        step={type === "number" ? "any" : undefined}
        value={getIn(value, path) ?? ""}
        placeholder={placeholder}
        onChange={(event) => {
          const raw = event.target.value;
          update(path, type === "number" ? (raw === "" ? null : Number(raw)) : raw);
        }}
        style={styles.input}
      />
    </div>
  );
}

function Visible({ ctx, path, label = "Show on site" }) {
  const { value, update } = ctx;
  return (
    <label style={{ ...styles.row, color: "#ddd", fontSize: "0.85rem" }}>
      <input type="checkbox" checked={getIn(value, path) !== false} onChange={(event) => update(path, event.target.checked)} />
      {label}
    </label>
  );
}

// A list of items with add / remove (and up / down) controls.
function List({ ctx, path, title, blank, render }) {
  const { value, update } = ctx;
  const items = getIn(value, path) || [];
  return (
    <div style={styles.section}>
      <div style={{ ...styles.row, justifyContent: "space-between" }}>
        <strong style={{ color: "#ddd" }}>{title}</strong>
        <button type="button" style={styles.small} onClick={() => update(path, (list = []) => [...list, blank()])}>
          + Add
        </button>
      </div>
      {items.map((item, index) => (
        <div key={index} style={{ ...styles.section, background: "rgba(0,0,0,0.12)" }}>
          {render([...path, index], item, index)}
          <div style={styles.row}>
            <button type="button" style={styles.small} disabled={index === 0} onClick={() => update(path, (list) => moveStop(list, index, -1))}>
              ↑
            </button>
            <button type="button" style={styles.small} disabled={index === items.length - 1} onClick={() => update(path, (list) => moveStop(list, index, 1))}>
              ↓
            </button>
            <button type="button" style={styles.danger} onClick={() => update(path, (list) => list.filter((_, i) => i !== index))}>
              Remove
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function JourneyEditor({
  value,
  onChange,
  languages,
  locale,
  isRtl,
  onAutoTranslate,
  translatingField,
  onUpload,
}) {
  const [uploadingPass, setUploadingPass] = useState(null);
  const codes = languages.map((language) => language.code);
  const update = (path, next) => onChange((prev) => setIn(prev, path, typeof next === "function" ? next(getIn(prev, path)) : next));
  const ctx = { value, update, locale, isRtl, onAutoTranslate, translatingField };

  const uploadPass = async (index, file) => {
    if (!file || !onUpload) return;
    setUploadingPass(index);
    try {
      const url = await onUpload(file);
      update(["passes", index, "fileUrl"], url);
    } finally {
      setUploadingPass(null);
    }
  };

  const stopTitle = (stop) => stop.title?.[locale] || stop.title?.en || stop.id;

  return (
    <div className="journey-editor" style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <p style={{ color: "#a0a0a0", margin: 0, fontSize: "0.9rem" }}>
        The globe story at the top of the site. Edit text in the language chosen at the top of the admin; ✨ Translate
        fills the other languages from English. Save Draft, then Publish to put changes live.
      </p>
      <Visible ctx={ctx} path={["enabled"]} label="Show the journey (off: only name and buttons)" />

      <div style={styles.section}>
        <h4 style={styles.heading}>Intro</h4>
        <div style={styles.grid}>
          <Text ctx={ctx} path={["intro", "title"]} label="Name" />
          <Text ctx={ctx} path={["intro", "subtitle"]} label="Role line" />
          <Text ctx={ctx} path={["intro", "cta"]} label="Start button" />
        </div>
      </div>

      <div style={styles.section}>
        <h4 style={styles.heading}>Passport (start screen)</h4>
        <p style={styles.help}>
          Empty name fields are split from the Name above (first word = given name). The code line under the card is
          made from the English names.
        </p>
        <div style={styles.grid}>
          <Text ctx={ctx} path={["passport", "surname"]} label="Surname" />
          <Text ctx={ctx} path={["passport", "givenName"]} label="Given name" />
          <Text ctx={ctx} path={["passport", "basedIn"]} label="Based in" />
          <Text ctx={ctx} path={["passport", "nextDestination"]} label="Next destination" />
        </div>
      </div>

      <div style={styles.section}>
        <div style={{ ...styles.row, justifyContent: "space-between" }}>
          <h4 style={styles.heading}>Stops (chapters, in order)</h4>
          <button type="button" className="submit-btn" style={{ padding: "8px 16px", borderRadius: "8px", fontSize: "0.85rem" }} onClick={() => update(["stops"], (stops) => addStop(stops, languages))}>
            + Add stop
          </button>
        </div>
        {value.stops.map((stop, index) => {
          const path = ["stops", index];
          return (
            <details key={stop.id} style={{ ...styles.section, background: "rgba(0,0,0,0.12)" }}>
              <summary style={styles.summary}>
                <span>
                  {index + 1}. {stopTitle(stop)}
                </span>
                {stop.visible === false && <span style={{ color: "#EA4335", fontSize: "0.8rem" }}>hidden</span>}
                {(stop.lat === null || stop.lng === null) && <span style={{ color: "#FBBC05", fontSize: "0.8rem" }}>no map pin</span>}
              </summary>
              <div style={{ ...styles.row, marginTop: "10px" }}>
                <Visible ctx={ctx} path={[...path, "visible"]} />
                <button type="button" style={styles.small} disabled={index === 0} onClick={() => update(["stops"], (stops) => moveStop(stops, index, -1))}>
                  ↑ Move up
                </button>
                <button type="button" style={styles.small} disabled={index === value.stops.length - 1} onClick={() => update(["stops"], (stops) => moveStop(stops, index, 1))}>
                  ↓ Move down
                </button>
                <button
                  type="button"
                  style={styles.danger}
                  onClick={() => {
                    if (window.confirm(`Remove "${stopTitle(stop)}"?`)) update(["stops"], (stops) => removeStop(stops, stop.id));
                  }}
                >
                  Remove stop
                </button>
              </div>
              <div style={styles.grid}>
                <div>
                  <label style={styles.label}>Kind</label>
                  <select value={stop.kind} onChange={(event) => update([...path, "kind"], event.target.value)} style={styles.input}>
                    {KINDS.map(([kind, label]) => (
                      <option key={kind} value={kind}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <Plain ctx={ctx} path={[...path, "lat"]} label="Latitude (−90 to 90)" type="number" placeholder="e.g. 3.139" />
                <Plain ctx={ctx} path={[...path, "lng"]} label="Longitude (−180 to 180)" type="number" placeholder="e.g. 101.687" />
              </div>
              <div style={styles.grid}>
                <Text ctx={ctx} path={[...path, "place"]} label="Place" />
                <Text ctx={ctx} path={[...path, "dates"]} label="Dates" />
                <Text ctx={ctx} path={[...path, "title"]} label="Title" />
                <Text ctx={ctx} path={[...path, "organisation"]} label="Organisation" />
              </div>
              <Text ctx={ctx} path={[...path, "summary"]} label="Summary" multiline />
              <List ctx={ctx}
                path={[...path, "highlights"]}
                title="Highlights (bullets)"
                blank={() => emptyText(codes)}
                render={(itemPath) => <Text ctx={ctx} path={itemPath} label="Bullet" />}
              />
              <List ctx={ctx}
                path={[...path, "metrics"]}
                title="Key numbers (count up on the site)"
                blank={() => ({ label: emptyText(codes), value: "" })}
                render={(itemPath) => (
                  <div style={styles.grid}>
                    <Plain ctx={ctx} path={[...itemPath, "value"]} label="Value" placeholder="e.g. 80→95%" />
                    <Text ctx={ctx} path={[...itemPath, "label"]} label="Label" />
                  </div>
                )}
              />
              <List ctx={ctx}
                path={[...path, "badges"]}
                title="Company badges (e.g. merger history)"
                blank={() => ({ name: "", year: "" })}
                render={(itemPath) => (
                  <div style={styles.grid}>
                    <Plain ctx={ctx} path={[...itemPath, "name"]} label="Company" />
                    <Plain ctx={ctx} path={[...itemPath, "year"]} label="Year" />
                  </div>
                )}
              />
              <List ctx={ctx}
                path={[...path, "arcsTo"]}
                title="Arcs on the globe (places reached from here)"
                blank={() => ({ label: "", lat: null, lng: null })}
                render={(itemPath) => (
                  <div style={styles.grid}>
                    <Plain ctx={ctx} path={[...itemPath, "label"]} label="Place" />
                    <Plain ctx={ctx} path={[...itemPath, "lat"]} label="Latitude" type="number" />
                    <Plain ctx={ctx} path={[...itemPath, "lng"]} label="Longitude" type="number" />
                  </div>
                )}
              />
            </details>
          );
        })}
      </div>

      <List ctx={ctx}
        path={["passes"]}
        title="Boarding passes (CV downloads on the last stop)"
        blank={() => ({ label: emptyText(codes), fileUrl: "", visible: true })}
        render={(itemPath, pass, index) => (
          <>
            <div style={styles.grid}>
              <Text ctx={ctx} path={[...itemPath, "label"]} label="CV name" />
              <Plain ctx={ctx} path={[...itemPath, "fileUrl"]} label="PDF link" placeholder={index === 0 ? "Empty: uses the main CV" : "Upload or paste a link"} />
            </div>
            <div style={styles.row}>
              <label style={{ ...styles.small, display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <i className="fa-solid fa-upload" aria-hidden="true"></i>
                {uploadingPass === index ? "Uploading…" : "Upload PDF"}
                <input
                  type="file"
                  accept="application/pdf"
                  style={{ display: "none" }}
                  disabled={uploadingPass !== null}
                  onChange={(event) => uploadPass(index, event.target.files?.[0])}
                />
              </label>
              <Visible ctx={ctx} path={[...itemPath, "visible"]} />
            </div>
          </>
        )}
      />

      <List ctx={ctx}
        path={["stamps"]}
        title="Passport stamps (skills, on the AI stop)"
        blank={() => ({ label: emptyText(codes), icon: "fa-solid fa-star" })}
        render={(itemPath) => (
          <div style={styles.grid}>
            <Text ctx={ctx} path={[...itemPath, "label"]} label="Skill" />
            <Plain ctx={ctx} path={[...itemPath, "icon"]} label="Font Awesome icon class" placeholder="fa-solid fa-robot" />
          </div>
        )}
      />

      <List ctx={ctx}
        path={["certifications"]}
        title="Certifications (entry stamps)"
        blank={() => ({ name: emptyText(codes), issuer: emptyText(codes) })}
        render={(itemPath) => (
          <div style={styles.grid}>
            <Text ctx={ctx} path={[...itemPath, "issuer"]} label="Issuer (big word on the stamp)" />
            <Text ctx={ctx} path={[...itemPath, "name"]} label="Certificate" />
          </div>
        )}
      />

      <div style={styles.section}>
        <h4 style={styles.heading}>Contact gate</h4>
        <Text ctx={ctx} path={["gate", "replyTime"]} label="Reply-time sentence" />
        <p style={styles.help}>
          Optional, added after the gate&apos;s intro line, e.g. &quot;I reply within two working days.&quot; The gate&apos;s
          headline is the title of the last stop.
        </p>
      </div>

      <div style={styles.section}>
        <h4 style={styles.heading}>Projects section</h4>
        <Visible ctx={ctx} path={["projects", "visible"]} label="Show projects" />
        <List ctx={ctx}
          path={["projects", "items"]}
          title="Projects"
          blank={() => ({ name: "", url: "", summary: emptyText(codes), status: emptyText(codes), tags: [] })}
          render={(itemPath, project) => (
            <>
              <div style={styles.grid}>
                <Plain ctx={ctx} path={[...itemPath, "name"]} label="Name" />
                <Plain ctx={ctx} path={[...itemPath, "url"]} label="Link (optional)" placeholder="https://" />
              </div>
              <Text ctx={ctx} path={[...itemPath, "summary"]} label="Summary" multiline />
              <Text ctx={ctx} path={[...itemPath, "status"]} label="Status (optional)" />
              <p style={styles.help}>Empty: &quot;Live&quot; with the link, or &quot;On request&quot; without one.</p>
              <div>
                <label style={styles.label}>Tags (comma separated)</label>
                <input
                  type="text"
                  value={(project.tags || []).join(", ")}
                  onChange={(event) =>
                    update(
                      [...itemPath, "tags"],
                      event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean)
                    )
                  }
                  style={styles.input}
                />
              </div>
            </>
          )}
        />
        <Visible ctx={ctx} path={["awards", "visible"]} label="Show awards" />
        <List ctx={ctx}
          path={["awards", "items"]}
          title="Awards"
          blank={() => ({ title: emptyText(codes), year: "" })}
          render={(itemPath) => (
            <div style={styles.grid}>
              <Text ctx={ctx} path={[...itemPath, "title"]} label="Award" />
              <Plain ctx={ctx} path={[...itemPath, "year"]} label="Year" />
            </div>
          )}
        />
      </div>
    </div>
  );
}
