# The Journey (3D globe story) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the hero and Experience section with a CMS-driven, multilingual 3D globe story of Bahman's career, with a no-WebGL "Lite" timeline, CV boarding passes and an admin editor.

**Architecture:** Pure data helpers (`src/lib/journey/*`) normalise CMS content and do the maths. A React `Journey` component renders every chapter in the DOM (accessible, SEO) and owns the active chapter; an imperative three.js module (`createGlobe`), loaded with `import()` after first paint, draws the globe and flies the camera to the active chapter. Lite mode renders the same chapters as a vertical timeline without WebGL.

**Tech Stack:** Next.js 16.5 static export, React 19.3, three.js (new dependency), GSAP 3 + ScrollTrigger (existing), Firebase Firestore REST (existing), Playwright + axe (existing).

**Spec:** `docs/superpowers/specs/2026-12-12-journey-globe-design.md`

## Global Constraints

- Read `node_modules/next/dist/docs/` before Next-specific code (AGENTS.md); site stays `output: 'export'`, no server.
- No new outside hosts in `public/.htaccess` CSP; three.js is bundled, the land mask is a local file.
- Every visible journey fact comes from `data.journey` (CMS or `DEFAULT_JOURNEY`); no hard-coded career text in components.
- Localised text shape `L = { en, fa, de, ms, es }`; read with `pickText(L, locale)` (falls back to `en`, then `""`).
- three.js + scene code ≤ 180 KB gzipped; pixel ratio capped at 1.5 desktop / 1.25 phone; render loop pauses when tab hidden or globe off-screen.
- Canvas is `aria-hidden="true"`; every chapter exists in the DOM as `<ol class="journey-chapters">` items with headings; pins/rail are `<button>`s.
- Lite mode when: `prefers-reduced-motion`, no WebGL, `navigator.deviceMemory <= 2`, `hardwareConcurrency <= 2`, WebGL context lost, or the user toggled it (localStorage `journey-lite` = `"1"`).
- All existing behaviour keeps passing: axe WCAG 2.2 AA (desktop + 360px), CSP with no blocked requests, reduced motion, RTL, `npm run lint`, `npm run build`, `npm test`.
- Each finished task: `npm run lint && npm run build && npm test` green, then `git checkout -- out && git clean -fdq out` before committing (out/ is only rebuilt in the final task).

## Review Focus

1. **Partly filled CMS stop** (missing lat/lng, missing Persian text, empty highlights): no pin for it, English text shown, no crash — tested in Task 1 (`normalizeJourney`) and Task 3 (`skips pins without coordinates`).
2. **All stops hidden or `journey.enabled === false`**: page still renders name, CTAs and the rest of the site — tested in Task 2 (`journey disabled`).
3. **WebGL context lost / unavailable mid-visit**: switches to Lite without a blank screen — tested in Task 3 (`falls back to Lite when WebGL is missing`).
4. **Persian (RTL)**: rail mirrors; ArrowLeft advances, ArrowRight goes back; cards right-aligned — tested in Task 2 (`RTL keys`).
5. **Boarding pass with empty `fileUrl`** or hidden: not rendered; a filled one is a real link with `download`-style label opening in a new tab — tested in Task 4 (`boarding passes`).

---

### Task 1: Journey data model, defaults and maths

**Files:**
- Create: `src/lib/journey/defaults.js`, `src/lib/journey/normalize.js`, `src/lib/journey/geo.js`
- Modify: `src/lib/defaultContent.js` (add `journey: DEFAULT_JOURNEY`), `src/app/page.js` (CMS load adds `journey`)
- Test: `tests/journey-data.spec.js`

**Interfaces:**
- Produces:
  - `DEFAULT_JOURNEY` — object of the spec §6 shape filled with spec §4 story (8 stops, ids `intro, chalus, move, msc, singtel, sap, ai, europe`; `kind` per spec; Chalus 36.655,51.420; Kuala Lumpur 3.139,101.687; Stoke-on-Trent 53.003,-2.179; Europe target Frankfurt 50.110,8.682; SAP stop `badges` `[{SellbyTel,2017},{Webhelp,2018},{Concentrix,2024}]`, `metrics` CSAT "80→95%", onboarding "−45%", chatbot "−35%"; `arcsTo` Singapore, Sydney, Tokyo, Bengaluru, Seoul (APJ) and Frankfurt, London, Paris (EMEA); `passes` "Operations & Leadership" and "AI Transformation" with `fileUrl: ""` (first pass falls back to existing `cvUrl`); awards and projects from the CV, `visible: true`). English text complete; `fa/de/ms/es` may be `""`.
  - `pickText(value: L | string | null, locale: string): string`
  - `normalizeJourney(raw: unknown, defaults = DEFAULT_JOURNEY, languages: {code}[]): Journey` — deep-merges per stop by `id`, fills every `L` for every language, coerces `lat/lng` to numbers or `null`, drops stops with `visible === false` into `hiddenStops` (kept for admin), never throws.
  - `visibleStops(journey): Stop[]`
  - `latLngToVector(lat: number, lng: number, radius: number): {x, y, z}` (y up, lng 0 at +z)
  - `arcPoints(a: {lat,lng}, b: {lat,lng}, radius: number, segments = 64): {x,y,z}[]` — great-circle slerp lifted by `radius * 0.15 * sin(πt)` scaled by angular distance.

- [ ] **Step 1: Write failing tests** in `tests/journey-data.spec.js` (Playwright test runner, no browser):
  - `pickText falls back to English`: `pickText({en:"Hi",fa:""},"fa") === "Hi"`, `pickText("Plain","de") === "Plain"`, `pickText(null,"en") === ""`.
  - `default story has the 8 stops in order`: ids equal the list above; SAP stop has 3 badges with years 2017/2018/2024.
  - `normalizeJourney survives junk`: `normalizeJourney(null)` equals defaults' ids; `normalizeJourney({stops:[{id:"chalus",lat:"x"}]}).stops.find(s=>s.id==="chalus").lat === 36.655` (bad value → default); unknown stop `{id:"new",lat:1,lng:2,title:{en:"T"}}` is appended; `{id:"msc",visible:false}` removes it from `visibleStops`.
  - `fills every language`: with languages `en,fa,de`, every stop title has keys `en,fa,de`.
  - `latLngToVector`: `(0,0,1)` → `{x:0,y:0,z:1}` within 1e-9; `(90,0,2)` → y = 2.
  - `arcPoints`: 65 points, first ≈ `latLngToVector(a)`, last ≈ `latLngToVector(b)`, midpoint length > radius.
- [ ] **Step 2: Run** `npx playwright test tests/journey-data.spec.js --project=desktop` → FAIL (modules missing).
- [ ] **Step 3: Implement** the three modules with the signatures above; add `journey: DEFAULT_JOURNEY` to `DEFAULT_CMS_DATA`; in `page.js` load add `journey: normalizeJourney(ex(f.journey), DEFAULT_JOURNEY, loadedLangs)` and use `normalizeJourney(undefined, …)` for the initial state.
- [ ] **Step 4: Run** the same command → PASS; then full `npm test` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Add journey content model, defaults and globe maths"`.

### Task 2: Journey section (DOM story, rail, card, keys, scroll) + Lite timeline

**Files:**
- Create: `src/components/journey/Journey.js`, `ChapterCard.js`, `ChapterRail.js`, `JourneyLite.js`, `src/lib/journey/useLiteMode.js`; styles appended to `src/app/globals.css` under a `/* ── Journey ── */` heading (existing pattern)
- Modify: `src/app/page.js` (replace hero `<section id="hero">` and `<Experience>` with `<Journey>`; header nav), `src/components/SiteHeader.js` (optional `actions` slot for Lite toggle), `tests/site.spec.js`
- Test: `tests/journey.spec.js`

**Interfaces:**
- Consumes: `visibleStops`, `pickText` (Task 1).
- Produces:
  - `<Journey data locale lite onToggleLite />` renders `<section id="journey" aria-labelledby="journey-title">` containing: intro (`h1` name, tagline, `.hero-actions` CTAs kept), `<ol class="journey-chapters">` with one `<li class="journey-chapter" data-stop-id>` per visible stop (heading `h2`, place, dates, summary, highlights), `<ChapterRail>` and `<ChapterCard>`; in Lite renders `<JourneyLite>` instead of the rail/card/globe slot.
  - `activeIndex` state; `goTo(index)` clamps; `onActiveChange(index)` prop consumed later by the globe.
  - `<div class="journey-globe-slot" />` placeholder (Task 3 mounts the canvas here).
  - `useLiteMode(): { lite: boolean, setLite(boolean) }` — evaluates the Global Constraints rules on mount; persists user choice.
  - Header nav ids become `journey, about, skills, projects, contact` (projects added in Task 4; include only if section exists).
- Scroll: each chapter `<li>` is a ScrollTrigger step (`start: "top center"`) that calls `goTo(i)`; rail buttons and keys call `goTo` and `scrollToSection`-style scroll to that `<li>`. Keys: `ArrowRight/ArrowDown` next and `ArrowLeft/ArrowUp` previous in LTR; Left/Right swapped when `document.dir === "rtl"`; digits `1–9` jump. Keys only while focus is inside `#journey`.
- Card: `role="region"` labelled by the chapter title, opened by rail/pin, closable with Escape (returns focus to the trigger).

- [ ] **Step 1: Write failing e2e tests** in `tests/journey.spec.js` (Firebase blocked as in `site.spec.js`):
  - `every chapter is in the page`: `.journey-chapter` count = 8; first heading contains "Chalus" place text or the intro; `#journey h1` contains "Bahman".
  - `rail opens the right chapter`: click rail button 5 → `.journey-card h2` contains "SAP"; `aria-current="step"` on that rail button.
  - `keyboard moves through chapters`: focus rail, press ArrowRight twice → active index 2.
  - `RTL keys`: select `fa`; ArrowLeft advances.
  - `Escape closes the card and restores focus`.
  - `Lite timeline on reduced motion`: `emulateMedia({reducedMotion:"reduce"})` → `.journey-lite` visible, `.journey-globe-slot` absent, all 8 chapters visible.
  - `Lite toggle persists`: click header "Lite" → reload → `.journey-lite` visible.
  - `journey disabled`: route Firestore to return `{fields:{journey:{mapValue:{fields:{enabled:{booleanValue:false}}}}}}` → `h1` and CTAs still visible, no `.journey-chapters`.
- [ ] **Step 2: Update `tests/site.spec.js`**: menu loop ids `["journey","skills","contact"]`; replace `.timeline-item` checks with `.journey-chapter`; reduced-motion test asserts `.journey-lite` and opacity 1 of `#journey h1`.
- [ ] **Step 3: Run** `npm run build && npm test` → new tests FAIL.
- [ ] **Step 4: Implement** components, hook, CSS (glass card consistent with `.glass-card`, rail dots ≥ 24px targets, focus rings like `.about-dot`), wiring in `page.js`; delete the hero word-cloud/map JSX and its effects (keep `HELLO_CLOUD` data for Task 3); remove `<Experience>` usage (keep file until Task 6 cleanup).
- [ ] **Step 5: Run** `npm run lint && npm run build && npm test` → PASS (axe clean).
- [ ] **Step 6: Commit** `git commit -m "Tell the career as a journey: chapters, rail, cards and Lite timeline"`.

### Task 3: The 3D globe

**Files:**
- Create: `scripts/build-land-mask.mjs`, `public/journey/land-mask.png` (generated, committed), `src/components/journey/globe/createGlobe.js`, `src/components/journey/GlobeCanvas.js`
- Modify: `package.json` (deps `three`; devDeps `world-atlas`, `topojson-client`, `@napi-rs/canvas` for the script only; script `"land-mask": "node scripts/build-land-mask.mjs"`), `src/components/journey/Journey.js`
- Test: `tests/journey-globe.spec.js`

**Interfaces:**
- Consumes: `latLngToVector`, `arcPoints`, `visibleStops`, `pickText`; `Journey`'s `activeIndex` and `goTo`.
- Produces:
  - `createGlobe(canvas: HTMLCanvasElement, options: { stops: Stop[], locale: string, greetings: {text,color}[], onPinClick(index), onContextLost() }): { flyTo(index: number, opts?: {instant?: boolean}): void, setStops(stops, locale): void, resize(): void, pause(): void, resume(): void, dispose(): void }`
  - `<GlobeCanvas stops locale activeIndex onPinClick onFail />` — `import("./globe/createGlobe")` inside `useEffect` after first paint; IntersectionObserver + `visibilitychange` call `pause/resume`; `onFail` sets Lite.
- Scene: dotted land (instanced points sampled where mask pixel is land, ~25k desktop / ~10k phone), atmosphere glow (fresnel shader on a slightly larger sphere), pins (pulsing sprite per stop with coordinates), arcs (`arcPoints` → line with animated dash for the flight/reach), greetings as sprites rising from Iran on the intro; pointer parallax ±4°, drag rotate with ease-back; `flyTo` tweens camera with GSAP (1.6 s, `power2.inOut`); `kind: "move"`/`"next"` stops animate a travelling light along their arc.
- Land mask: 2048×1024 equirectangular PNG, white land on black, from `world-atlas/land-110m.json`; target ≤ 100 KB.

- [ ] **Step 1: Write failing tests** in `tests/journey-globe.spec.js`:
  - `globe canvas appears after load`: `.journey-globe-slot canvas` visible within 5 s; `aria-hidden="true"`.
  - `globe follows the active chapter`: clicking rail button 2 sets `data-active-stop="move"` on `#journey` (Journey sets it; the globe flies to it).
  - `skips pins without coordinates`: route CMS with a stop lacking lat → no console error; chapter still listed.
  - `falls back to Lite when WebGL is missing`: `addInitScript` stubbing `HTMLCanvasElement.prototype.getContext` to return `null` for `webgl/webgl2` → `.journey-lite` visible.
  - `stays within the bundle budget`: sum of gzipped sizes of `out/_next/static/chunks/*.js` containing the string `"WebGLRenderer"` ≤ 180 KB (read files from disk in the test, gzip with `node:zlib`).
  - Existing `no CSP blocks / page errors` test still passes with the globe.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Generate the mask** with `npm run land-mask`; check size ≤ 100 KB.
- [ ] **Step 4: Implement** `createGlobe` and `GlobeCanvas`; mount in Journey's slot when not Lite.
- [ ] **Step 5: Run** `npm run lint && npm run build && npm test` → PASS; take desktop/360 screenshots for the record (scratchpad, not committed).
- [ ] **Step 6: Commit** `git commit -m "Draw the journey on a real-time 3D globe"`.

### Task 4: Discoveries — stamps, badges, metrics, boarding passes, postcard, Projects

**Files:**
- Create: `src/components/journey/PassportStamps.js`, `CompanyBadges.js`, `MetricChips.js`, `BoardingPasses.js`, `Postcard.js`, `src/components/Projects.js`
- Modify: `ChapterCard.js` (renders badges/metrics for its stop), `Journey.js` (final chapter renders passes + postcard; stamps on the `ai`/`sap` stops), `src/app/page.js` (add `<Projects>` after Skills; nav), `src/components/FeedbackModal.js` (export an `openFeedback()` event the postcard calls — `window.dispatchEvent(new Event("open-feedback"))`, modal listens)
- Test: `tests/journey-extras.spec.js`

**Interfaces:**
- Consumes: `journey.passes`, `journey.stamps`, `journey.awards`, `journey.projects`, stop `badges/metrics`, top-level `cvUrl` fallback for pass 0.
- Produces: `<BoardingPasses passes cvUrl locale />` — `<a href target="_blank" rel="noopener" aria-label="{label} CV (PDF, opens in a new tab)">` per visible pass with non-empty URL; tear animation on click (skipped in reduced motion). `<Projects data locale />` → `<section id="projects">` with project cards and awards list, each hidden by its `visible` flag.

- [ ] **Step 1: Write failing tests**:
  - `boarding passes`: final chapter shows 2 passes when both URLs set (route CMS), 1 when the second `fileUrl` is `""`; first falls back to `cvUrl`; links have `target="_blank"`.
  - `merger badges count up in order`: SAP card shows SellbyTel → Webhelp → Concentrix with years.
  - `metrics show final values under reduced motion`: "95%" present immediately.
  - `postcard opens the feedback dialog`.
  - `projects and awards can be hidden`: route CMS `projects.visible=false` → no `#projects`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** lint/build/test → PASS.
- [ ] **Step 5: Commit** `git commit -m "Add passport stamps, merger badges, metrics, CV boarding passes and projects"`.

### Task 5: Admin Journey editor

**Files:**
- Create: `src/components/admin/JourneyEditor.js`
- Modify: `src/app/admin/page.js` — state `const [journey, setJourney] = useState(DEFAULT_JOURNEY)`; load (`normalizeJourney(data.journey, DEFAULT_JOURNEY, supportedLanguages)` next to `setCvUrl(data.cvUrl…)` ~line 1119 and in undo ~line 1499); include `journey` in both `dataPayload`s (draft ~1574, publish ~1610) and the undo snapshot; render `<JourneyEditor>` in the Content tab.
- Test: `tests/journey-admin.spec.js`

**Interfaces:**
- Consumes: `normalizeJourney`, `DEFAULT_JOURNEY`; admin's existing `handleAutoTranslate(fieldName, englishText, setFieldState)`, upload helper (the one at ~line 1361 — extract to `uploadToStorage(file, folder): Promise<string>` if needed).
- Produces: `<JourneyEditor value onChange languages onAutoTranslate onUpload />` — pure controlled component: per stop fields (place, lat, lng, dates, title, organisation, summary, highlights list, metrics list, badges list, arcs list, kind, visible), reorder up/down, add/remove stop; stamps list; passes (label + upload + visible); awards and projects with visibility switches. Uses existing admin input styles.

- [ ] **Step 1: Write failing component test** (mount `JourneyEditor` through a test-only page is not available in static export — instead test the pure helpers it uses): add `moveStop(stops, index, delta)`, `addStop(stops)`, `removeStop(stops, id)` to `src/lib/journey/normalize.js` with tests: move clamps at ends; `addStop` creates `id` unique and all languages; remove drops by id.
- [ ] **Step 2: Add an e2e smoke** `admin loads without errors` (login screen renders; no console errors) — existing CSP test covers it; extend to assert the admin bundle builds with `JourneyEditor` (grep `out/admin` chunk for `"Journey"`).
- [ ] **Step 3: Run** → FAIL. **Step 4: Implement** editor and wiring. **Step 5: Run** lint/build/test → PASS.
- [ ] **Step 6: Manual check** (owner, after deploy): edit a stop title in admin → Save Draft → Publish → visible on site; Auto-Translate fills fa/de/ms/es.
- [ ] **Step 7: Commit** `git commit -m "Edit the journey in the admin portal"`.

### Task 6: Phones, RTL, performance polish, cleanup and ship

**Files:**
- Modify: `src/components/journey/*` (bottom-sheet card ≤ 768px; optional gyro tilt after a tap on supported devices), `src/app/globals.css`, `README.md` (Journey section), remove `src/components/Experience.js`, `WorldMapSVG.js` and dead hero CSS/effects if unused, `firestore.rules` (journey lives inside `content/main`, no change expected — verify).
- Test: all suites.

- [ ] **Step 1: Write failing tests**: `phone card is a bottom sheet` (360px: `.journey-card` bottom = viewport height ± 2); `globe pauses when hidden` (dispatch `visibilitychange` with `document.hidden` stubbed → `#journey[data-globe-state="paused"]`).
- [ ] **Step 2: Implement**; remove dead code; update README.
- [ ] **Step 3: Verify** `npm run lint && rm -rf .next out && npm run build && CI=1 npm test` → all PASS; screenshots at 360 / 1280, Persian and Lite for the owner.
- [ ] **Step 4: Commit** source, then rebuild `out/` and commit it (`git add -A out`).
- [ ] **Step 5: Ship**: push `claude/journey-globe`; confirm `origin/main` is an ancestor; push `HEAD:main`; watch CI to green; tell the owner to Update from Remote → Deploy HEAD Commit in cPanel.

## Later (not in this plan)

- Cloudflare Worker at `bahmannoushabadi.me/api/*` for the visitor "Ask Bahman's AI" chat (Gemini key hidden), plus rate-limited contact form.
- Story 2: "Transformation HQ".
