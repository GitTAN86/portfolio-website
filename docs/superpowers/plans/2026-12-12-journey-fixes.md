# Journey Fixes Implementation Plan

> **Superseded** by `docs/superpowers/plans/2026-12-12-travel-world.md` (owner chose a full travel-world redesign after Round 1). Task 1 below is done (commit 523da6d); its remaining tasks are carried into the new plan.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix all 38 issues in the merged review findings, in seven rounds the owner tests locally, without changing the approved look.

**Architecture:** One reducer (`useJourneyState`) owns the current chapter, the travel target, the card and whether the Journey is on screen; scroll, rail, keys, pins, nav links, Lite view and restore all go through it. The sticky globe and HUD layers move into absolutely positioned wrappers so they end with the section. Every other fix is local CSS or component work.

**Tech Stack:** Next.js 16 static export, React 19, GSAP ScrollTrigger, three.js, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-12-journey-fixes-design.md` · Findings (issue numbers used below): `docs/superpowers/specs/2026-12-12-journey-fixes-findings.md`

## Global Constraints

- No visual redesign: the globe, card, rail, boarding passes and colours stay as approved.
- The page scrolls like a normal page: no snapping, no paged scrolling, no scroll-jacking.
- No new piece of state that can drift from `useJourneyState`; no fix by timer alone.
- Every issue gets a Playwright test that fails before its fix and passes after; the full suite stays green on both projects (desktop 1280×800, mobile 360×740).
- Work only on `claude/journey-globe`. After each round: `npm run lint` (0 errors), `npm run build`, `npm test`, push the branch, send screenshots and a "what to try" list, and **wait for the owner's OK before the next round**. Nothing to `main` until the owner approves round 7.
- `out/` is not committed during the rounds (reset after each build); it is rebuilt and committed once, before `main`.
- Tests serve `out/`, so a build comes before tests: `bash -c "npm run build >/dev/null && npm test"`.

## Review Focus

1. Right-to-left (fa) layout: every edge, rail and card fix must also hold with `dir="rtl"`. Tests in rounds 1, 3 and 4 include an fa variant.
2. Very short viewports (landscape phone 844×390, laptop 1366×768): card, rail and header must fit. Round 5 tests 844×390; round 3 tests the card at 1366×768.
3. Input during motion: wheel or touch while a jump is travelling must hand control to the visitor. Round 2 test "wheel during a jump cancels it".
4. Content edited in the CMS: long titles, many bullets, missing metrics. Round 4 test uses a 60-character title; round 3 test uses a card with 10 bullets.
5. Reduced motion: final values, no travel animation, Lite view. Round 3 test for metrics, round 6 test that reduced motion gives Lite.

---

### Task 1 (Round 1): The Journey ends where About begins — issues 1.1, 1.2, 1.3

**Files:**
- Modify: `src/components/journey/Journey.js`, `src/app/globals.css`
- Create: `tests/helpers/journey.js`, `tests/journey-fixes-r1.spec.js`

**Interfaces:**
- Produces: `tests/helpers/journey.js` exports `blockFirebase(page)`, `scrollToSection(page, id)` (layout top minus header, instant, then waits two frames), `layerBottoms(page)` → `{ stage, hud, section, about }` (client-rect bottoms/tops), `openChapter(page, index)` (rail click, waits for `data-card-open`).
- Produces: `#journey[data-in-journey]` attribute ("true"/absent) and `.journey-hud[inert]` when out of the Journey. Later rounds read these.

- [ ] **Step 1: Write the failing tests** in `tests/journey-fixes-r1.spec.js`:
  - `"globe and rail never reach into About"`: for viewports 1440×900 and the project default, scroll so About's top is at the header line; assert `stage.bottom <= about.top + 1` and `hud.bottom <= about.top + 1`; and `document.elementsFromPoint` at the About heading's centre contains no element inside `#journey`.
  - same assertion after selecting `fa` in the language menu (RTL).
  - `"leaving the Journey closes the card"`: `openChapter(page, 7)`, then wheel down in 120px steps until About's top is above mid-screen; expect `#journey` to have no `data-card-open` and `.journey-hud` to have `inert`.
  - `"the brand link closes the card and shows the hero actions"`: `openChapter(page, 5)`, click `.site-header__brand` (open the phone menu first if collapsed is not needed: the brand is always visible); expect no `data-card-open`, `data-active-stop` = `intro`, and `elementFromPoint` at the centre of `.hero-actions .cta-btn--primary` is inside that link.
  - `"Journey controls are not tabbable from About"`: at About, focus the About heading's first link or the section, press Tab 3×; the focused element is never inside `.journey-hud`.
- [ ] **Step 2: Run them, expect FAIL** — `bash -c "npm run build >/dev/null && npx playwright test tests/journey-fixes-r1.spec.js"`; the overlap and open-card assertions fail.
- [ ] **Step 3: Fix the edge.** Move `.journey-stage` and `.journey-hud` each into a wrapper `.journey-layer` (`position:absolute; inset:0; pointer-events:none`), with `#journey { position: relative }`; drop the `margin-bottom:-100vh` rules; the sticky children keep `top:0; height:100svh`. Their z-order stays: stage 0, body 1, hud 2.
- [ ] **Step 4: Track `inJourney`.** In `Journey.js`, an IntersectionObserver on the section with `rootMargin: "-50% 0px -50% 0px"` (the middle line) sets `inJourney`; when it turns false: close the card (blur focus if it was inside the card), set `data-in-journey` absent and `inert` on `.journey-hud`. CSS hides `.journey-hud[inert]` (opacity 0, transition 0.3s; none with reduced motion).
- [ ] **Step 5: Home closes the card.** A click on any `a[href="#journey"]` (brand, nav) closes the card without moving focus into the Journey and sets the active chapter to the first stop.
- [ ] **Step 6: Run the round's tests, then the whole suite** — expect PASS, suite green.
- [ ] **Step 7: Commit, push, report.** `git add src tests && git commit -m "End the Journey where About begins and close the card on leaving"`; `git checkout -- out && git clean -fdq out`; push; screenshots at 1440×900 and 390×844 of About after the Journey, and of the hero after the brand click.

### Task 2 (Round 2): One source of truth — issues 2.1–2.7

**Files:**
- Create: `src/lib/journey/journeyState.js` (pure reducer), `src/lib/journey/useJourneyState.js` (hook: scroll reading, travel, restore)
- Modify: `src/components/journey/Journey.js`, `src/lib/scrollToSection.js`, `src/components/SiteHeader.js`
- Test: `tests/journey-state.spec.js` (pure reducer), `tests/journey-fixes-r2.spec.js`

**Interfaces:**
- Produces: `journeyReducer(state, event)` with state `{ active: number, target: number|null, cardOpen: boolean, inJourney: boolean }` and events `{type:"scrolled", index}`, `{type:"request", index, openCard}`, `{type:"arrived"}`, `{type:"userScroll"}`, `{type:"close"}`, `{type:"left"}`, `{type:"entered"}`, `{type:"home"}`.
- Produces: `useJourneyState({ sectionRef, stops, lite })` → `{ state, request(index, {openCard, trigger}), close(), home() }`; stores the active stop id in `sessionStorage["journey-stop"]`.
- Consumes: Task 1's `data-in-journey` behaviour (now driven by the reducer's `inJourney`).

- [ ] **Step 1: Reducer tests** (`tests/journey-state.spec.js`, no browser): `scrolled` changes `active` only when `target` is null; `request` sets both `active` and `target` and opens the card when asked; `userScroll` clears `target`; `scrolled` to a different chapter while `cardOpen` closes the card; `left` closes the card; `home` gives `{active:0, target:null, cardOpen:false}`.
- [ ] **Step 2: Browser tests** (`tests/journey-fixes-r2.spec.js`):
  - `"fast scroll up and down settles on the right chapter"` (2.1): wheel 30×300px down, then 30×−300px up to y=0; `data-active-index` = 0. Repeat stopping mid-Journey; the active chapter equals the chapter crossing the middle line.
  - `"wheel during a jump cancels it"` (2.6): click rail 7, after 200 ms wheel up 3×120px; after settle, active = chapter at the middle line, never 7.
  - `"Lite view keeps the chapter"` (2.2): go to chapter 4, toggle Lite on → the Lite item for chapter 4 is in view; toggle off → `data-active-stop` = msc (chapter 4's id) and its panel is in view.
  - `"reload keeps the chapter"` (2.3): go to chapter 6, reload → `data-active-stop` unchanged, its panel in view, no card covering the header.
  - `"resize and rotation keep the chapter"` (2.4): mobile project, chapter 5 open → setViewportSize 740×360 → back; `data-active-stop` = sap, About not in view.
  - `"scrolling inside the card stays in the card"` (2.5): open SAP card at 1366×768, wheel over the card → `window.scrollY` unchanged, card `scrollTop` > 0, `data-active-stop` unchanged.
  - `"nav Journey goes to the top, one active pill"` (2.7): click Contact then Journey → `scrollY` = 0, the h1 fully visible, exactly one `[aria-current="true"]` in the nav.
- [ ] **Step 3: Implement** the reducer, then the hook: one rAF-throttled scroll listener computes the chapter crossing the middle line and dispatches `scrolled`; `wheel`/`touchmove`/scroll keys during travel dispatch `userScroll`; travel ends on `scrollend` or when position is reached; `history.scrollRestoration = "manual"`; on mount, Lite toggle, `resize` (debounced 150 ms) and language change, re-scroll to the stored stop id after two frames. Remove `SCROLL_LOCK_MS` and the per-chapter `onToggle` triggers (keep the reveal tweens). The card container gets `overscroll-behavior: contain`. `scrollToSection(event, "journey")` scrolls to 0 and calls `home()` via the existing `open-feedback`-style CustomEvent `journey-home`. SiteHeader's active pill comes from one observer that picks the single section crossing the middle line.
- [ ] **Step 4: Run tests, expect PASS; full suite green.**
- [ ] **Step 5: Commit, push, report** with a short screen video of fast scrolling and the Lite/reload/rotation checks.

### Task 3 (Round 3): Card and tiles — issues 3.1–3.7

**Files:** Modify `ChapterCard.js`, `MetricChips.js`, `ChapterContent.js`, `BoardingPasses.js`, `globals.css`. Test `tests/journey-fixes-r3.spec.js`.

**Interfaces:** Consumes `close()` from Task 2 for the sheet drag.

- [ ] **Step 1: Failing tests:**
  - `"long card fits between header and floating buttons"` (3.1): 1366×768 and 1280×720, SAP card: `card.top >= header.bottom`, `card.bottom <= feedbackButton.top`; when `scrollHeight > clientHeight` the card has `data-more-below`. Also with a CMS stop of 10 bullets (Review Focus 4).
  - `"metrics never show a false value"` (3.2): sample the SAP tiles' text every animation frame for 2 s; each sample of the CSAT tile matches `/^80→\d+%$/` with the number in [80,95]; `40+` tile never wraps (its height is constant); tile widths constant. With reduced motion, the first sample is the final text.
  - `"metrics read correctly in Persian"` (3.3): fa, SAP card: tile text box is LTR (`dir="ltr"` or `unicode-bidi: isolate`) and visually "80→95%" (compare left x of "80" < left x of "95").
  - `"English fallback in Persian is laid out left-to-right"` (3.4): fa, singtel card: the paragraph with English fallback has `dir="ltr"`; translated fields don't.
  - `"phone card shows the bullet points"` (3.5): mobile, SAP card has ≥ 5 visible `li`.
  - `"boarding pass stub comes back"` (3.6): click the pass (popup blocked by route), after 1.5 s the stub is visible.
  - `"sheet: dragging the handle down closes it; swiping it never moves the page"` (3.7): mobile, touch drag on the handle 150px down → no `data-card-open`; touch swipe inside the sheet → `scrollY` unchanged; sheet bottom ≤ viewport height.
- [ ] **Step 2: Run, expect FAIL.** **Step 3: Implement:** card `max-height: calc(100svh - var(--header-height) - var(--fab-clearance))` with internal scroll and a bottom fade shown via `data-more-below`; MetricChips parse "prefix + number + suffix" for every number and count only from the first number to the final one (`80→95%` counts 80→95), with `font-variant-numeric: tabular-nums` and `min-width` set from the final text; metric value elements get `dir="ltr"`; `pickText` gains `pickTextWithLang(value, locale) → {text, lang}` so components set `dir="ltr" lang="en"` on fallbacks; narrow the teaser-bullets rule to `.journey-chapter__panel`; remove `is-torn` on `animationend`; sheet handle uses pointer events (drag > 80px down → `close()`), the sheet gets `overscroll-behavior: contain` and `touch-action: pan-y`. **Step 4: PASS, suite green. Step 5: commit, push, report.**

### Task 4 (Round 4): Rail — issues 4.1–4.7

**Files:** Modify `ChapterRail.js`, `globals.css`, `Journey.js` (globe side on language change). Test `tests/journey-fixes-r4.spec.js`.

- [ ] **Step 1: Failing tests:**
  - `"rail buttons never move"` (4.1): record each button's centre on chapters 0, 1, 4, 7 and while hovering/focusing; max drift ≤ 1px.
  - `"long names wrap instead of cutting"` (4.2): chapter 4 label's `scrollWidth <= clientWidth` and it contains the full title; CMS title of 60 characters wraps to ≤ 2 lines.
  - `"one label at a time"` (4.3): click 3 then 0; sample every frame for 500 ms; never two labels with opacity > 0.1.
  - `"phone rail never covers chapter text"` (4.4): mobile, at each chapter, the active panel's first line is below the rail's bottom.
  - `"phone targets are at least 44px"` (4.5): every rail button's box ≥ 44×44 at 360 and 320 width; no overlap.
  - `"switching to Persian moves the globe to its side at once"` (4.6): on chapter 5 switch to fa → within 1.5 s `data-globe` layout side = left (globe shift attribute) and the active label not clipped.
  - `"every rail button has a fixed name"` (4.7): each button has `aria-label` "Chapter N: title" (intro: its title).
- [ ] **Step 2: FAIL. Step 3: Implement:** fixed-width number column; label `position:absolute` beside it (inline-end), `max-width: 14rem`, wraps to 2 lines, shown only for `aria-current`/hover/focus with a 150 ms cross-fade; phone rail = horizontal strip, 44px targets, scrollable if needed, and the chapter flow gets `scroll-margin-top`/padding equal to header + rail; `setLayout` is re-applied when `dir` changes. **Step 4: PASS. Step 5: commit, push, report.**

### Task 5 (Round 5): Screen sizes and floating buttons — issues 5.1–5.6

**Files:** Modify `globals.css`, `FeedbackModal.js`, `AdminLink` component, `Journey.js` (hero scrim class), `createGlobe.js` (dim greetings behind the hero centre). Test `tests/journey-fixes-r5.spec.js`.

- [ ] **Step 1: Failing tests:**
  - `"landscape phone: header and rail do not collide"` (5.1): 844×390 fresh load and with a card open; no two of brand, nav controls, Lite button, language select, rail buttons, card close overlap (pairwise rect test); brand text not truncated.
  - `"floating buttons never cover text"` (5.2): at 390×844, 1280×720 and 844×390, scroll through every section in 200px steps; at each step no text node's rect under the Feedback or lock button (check `elementsFromPoint` at the buttons' centres hits no `p, h1–h3, li, a` outside the button).
  - `"dialog backdrop covers the Feedback button"` (5.3): open the dialog; `elementFromPoint` at the Feedback button's centre is the backdrop/dialog.
  - `"hero text is readable over the globe"` (5.4): the hero block has the scrim class and greetings within the hero rect have opacity ≤ 0.25 (globe exposes `data-greetings-dimmed`).
  - `"small phone shows the hero actions"` (5.5): 320×568, `.hero-actions` bottom ≤ 568.
  - `"header is near-opaque"` (5.6): header background alpha ≥ 0.92.
- [ ] **Step 2: FAIL. Step 3: Implement:** compact layout also when `max-height: 500px`; Feedback/lock become 44px icon buttons below 768px or 500px height, sections get `padding-bottom` for them, they hide while `data-card-open`, and the dialog backdrop sits above them; hero scrim = radial gradient behind `.journey-intro`; greeting sprites fade by distance to the screen centre while chapter 0 is active; hero spacing tightens below 375px; header background opacity 0.95. **Step 4: PASS. Step 5: commit, push, report.**

### Task 6 (Round 6): Keyboard and accessibility — issues 6.1–6.5

**Files:** Modify `Journey.js`, `ChapterCard.js`, `src/app/page.js`. Test `tests/journey-fixes-r6.spec.js`.

- [ ] **Step 1: Failing tests:**
  - `"Escape returns focus to a visible control"` (6.1): Start → Tab → Enter → ArrowDown → Escape; focused element is the active rail button and its rect is inside the viewport below the header.
  - `"Tab after Start reaches the visible chapter"` (6.2): Start, wait, Tab → focus inside the active chapter's panel; Enter does not change `data-active-stop` to an earlier chapter. Also Tab immediately (during travel).
  - `"Tab out of the card does not jump to the top"` (6.3): open card, Tab past its last control → `scrollY` within ±50px of before.
  - `"keys work when the Journey is on screen"` (6.4): load, no focus, press `5` → active chapter 5; with the feedback dialog open, `5` does nothing.
  - `"main wraps the page content"` (6.5): `main` contains `#journey`, `#about`, `#skills`, `#projects`; the skip link moves focus into `main`.
  - `"reduced motion gives Lite view"` (Review Focus 5): emulate reduced motion → `.journey--lite`.
- [ ] **Step 2: FAIL. Step 3: Implement:** `close()` focuses the active rail button (`preventScroll`) when the trigger is gone or off-screen; `request()` from Start/keys moves focus to the new chapter panel (`tabIndex=-1`, `preventScroll`) after arrival; on Tab from the card's last focusable, focus moves to the next rail button (`preventScroll`), so the page never jumps; document-level key handler active while `inJourney` and no dialog/form has focus; `page.js` wraps Journey…Projects in `<main id="main-content" tabIndex={-1}>` and moves Footer out. **Step 4: PASS. Step 5: commit, push, report.**

### Task 7 (Round 7): Other sections and polish — issues 7.1–7.7, then the final independent re-check

**Files:** Modify `Skills` component and its reveal, `Footer` CSS, `globals.css`, `Projects.js` CSS, `src/lib/defaultContent.js`, `FeedbackModal.js` + labels. Test `tests/journey-fixes-r7.spec.js`.

- [ ] **Step 1: Failing tests:** `"skill cards are visible when on screen"` (7.1: scroll Skills into view instantly, within 1.5 s every card opacity = 1); `"footer icons stay round"` (7.2: 320×568, width = height ±1); `"no sideways scroll"` (7.3: `scrollWidth <= innerWidth` at 320/390; gap Awards→Footer ≤ 160px at 390); `"section seam is a gradient"` (7.4: element between Journey and About has a gradient background); `"project titles have padding"` (7.5: title right edge ≤ card right − 16px); `"language menu says Español"` (7.6); `"Feedback speaks the page language"` (7.7: fa → button label and dialog title from `JOURNEY_LABELS`-style table, not English).
- [ ] **Step 2: FAIL. Step 3: Implement** each locally. **Step 4: PASS, full suite green.**
- [ ] **Step 5: Final check:** dispatch the independent QA reviewer again with the findings list; every one of the 38 issues must be reported fixed or explained. Fix any regression it finds with a test first.
- [ ] **Step 6: Commit, push, report to the owner.** After the owner approves: rebuild and commit `out/`, then (with the owner's explicit OK) push to `main` and give the cPanel steps.
