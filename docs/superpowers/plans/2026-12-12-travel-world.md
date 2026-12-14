# Travel World Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the whole public page into one travel world (passport start screen, Journey, passport About and Skills, departures board, departure gate) and fix every review finding that still applies, one owner-tested round at a time.

**Architecture:** `useJourneyState` (one reducer) owns the current chapter, travel target, card and Journey visibility. New document components (passport, spread, visas, board, gate) read today's CMS fields through one adapter, `toTravelWorld(data, locale)`, so no fact is stored twice. Old sections, confetti and per-section themes are deleted.

**Tech Stack:** Next.js 16 static export, React 19, GSAP ScrollTrigger, three.js, Firebase (Firestore REST on the page, SDK in admin), EmailJS, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-12-travel-world-design.md` (mockups in `docs/superpowers/specs/assets/travel-world/`). Still in force: `docs/superpowers/specs/2026-12-12-journey-fixes-design.md` sections 1–6 and the findings list `docs/superpowers/specs/2026-12-12-journey-fixes-findings.md` (issue numbers below).

## Global Constraints

- Colours: night `#060b1e`, atlas `#3d7bff`, foil `#d9ae5f`, paper `#f2ead9`, ink `#1a2340`; stamp inks `#9e2f3c`, `#1e7f72`, `#5b47b8`, `#23407e`. Paper only for documents.
- Fonts already loaded: Space Grotesk, Outfit, Playfair Display, Fira Code, Vazirmatn. No new font requests.
- No text across the globe. No scroll-jacking. No state outside `useJourneyState` for chapter, target, card or Journey visibility.
- Every content string comes from the CMS (with defaults); new fields are editable in admin (Task 9).
- Each finding gets a Playwright test that fails before its fix; suite green on desktop (1280×800) and mobile (360×740).
- Work only on `claude/journey-globe`. Per round: lint 0 errors, build, full suite, push the branch, screenshots + "what to try", **wait for the owner's OK**. `out/` reset after each build; committed once before `main`. Nothing to `main` until the owner approves Round 9.
- Tests serve `out/`: `bash -c "npm run build >/dev/null && npm test"`. Shared helpers: `tests/helpers/journey.js` (from Round 1).

## Review Focus

1. Persian (RTL): passport side, spread page order, board columns, gate. Tests in Rounds 3, 6, 7 include fa.
2. Short viewports (844×390, 1366×768): passport, card, spread and board fit or scroll inside. Round 8 tests both.
3. Input during motion: wheel/touch during a jump hands control back (Round 2 test).
4. CMS edge content: long names, a 60-character stop title, 10 bullets, no projects, no awards, no certifications, a single About slide. Rounds 4, 6, 7 test the empty and long cases.
5. Reduced motion and Lite view: every document present without the globe; no flip or open animation. Round 8 tests both.

---

### Task 1 (Round 1) — DONE (commit 523da6d)
The Journey ends where About begins (findings 1.1–1.3). Tests: `tests/journey-fixes-r1.spec.js`. Produces `#journey[data-in-journey]`, `.journey-hud[inert]`, `tests/helpers/journey.js`.

### Task 2 (Round 2): One source of truth — findings 2.1–2.7

**Files:** Create `src/lib/journey/journeyState.js`, `src/lib/journey/useJourneyState.js`; modify `Journey.js`, `src/lib/scrollToSection.js`, `SiteHeader.js`. Tests `tests/journey-state.spec.js`, `tests/journey-fixes-r2.spec.js`.

**Interfaces:**
- Produces `journeyReducer(state, event)`; state `{ active: number, target: number|null, cardOpen: boolean, inJourney: boolean }`; events `scrolled{index}`, `request{index, openCard}`, `arrived`, `userScroll`, `close`, `left`, `entered`, `home`.
- Produces `useJourneyState({ sectionRef, stops, lite })` → `{ state, request(index, { openCard, trigger }), close(), home() }`; persists the active stop id in `sessionStorage["journey-stop"]`.
- Consumes Round 1's IntersectionObserver, which now dispatches `left`/`entered`.

- [ ] **Step 1: reducer tests** (no browser): `scrolled` changes `active` only when `target` is null; `request` sets `active` and `target`, opens the card when asked; `userScroll` clears `target`; `scrolled` to another chapter while `cardOpen` closes the card; `left` closes the card; `home` → `{active:0, target:null, cardOpen:false}`.
- [ ] **Step 2: browser tests:** "fast scroll up and down settles on the right chapter" (2.1: 30 wheel steps of ±300px; at y=0 active = 0; mid-Journey active = chapter crossing the middle line); "wheel during a jump cancels it" (2.6: click 7, after 200 ms wheel up 3×120px; settled active ≠ 7 and equals the middle-line chapter); "Lite view keeps the chapter" (2.2: chapter 4 → Lite on → its Lite item in view → Lite off → `data-active-stop` = msc); "reload keeps the chapter" (2.3: chapter 6, reload → same stop, panel in view); "resize and rotation keep the chapter" (2.4: mobile, chapter 5 open, 740×360 and back → sap, About not in view); "scrolling inside the card stays in the card" (2.5: 1366×768 SAP card, wheel over card → `scrollY` unchanged, card `scrollTop` > 0); "nav Journey goes to the top, one active pill" (2.7: Contact then Journey → `scrollY` 0, h1 visible, one `[aria-current="true"]`).
- [ ] **Step 3: FAIL. Step 4: implement:** one rAF-throttled scroll reader → `scrolled`; wheel/touchmove/scroll keys during travel → `userScroll`; travel ends on `scrollend` or arrival; `history.scrollRestoration = "manual"`; restore by stop id after mount, Lite toggle, debounced resize (150 ms) and language change; delete `SCROLL_LOCK_MS` and per-chapter `onToggle` triggers (keep reveals); card `overscroll-behavior: contain`; `scrollToSection(…, "journey")` → top + `home()` via a `journey-home` CustomEvent; SiteHeader's active pill from one middle-line observer. **Step 5: PASS, suite green; commit, push, report.**

### Task 3 (Round 3): Start screen passport and header — replaces the old hero (closes 5.4, 5.5, 5.6)

**Files:** Create `src/components/travel/Passport.js`, `src/lib/travel/toTravelWorld.js`; modify `Journey.js` (intro renders Passport), `SiteHeader.js`, `globals.css`, `createGlobe.js` (keep greetings off the passport side). Test `tests/travel-r3.spec.js`, `tests/travel-data.spec.js`.

**Interfaces:**
- Produces `toTravelWorld(data, locale)` → `{ passport: { surname, givenName, occupation, basedIn, nextDestination, photo, cvUrl, code: [line1, line2] }, record: [{ year, place, line }], visas: [{ title, text }], certifications: [{ name, issuer }], board: [{ name, summary, tags, url, status }], awards, gate: { title, text, replyTime, passes, links } }`. `surname`/`givenName` default from `heroName` split at the last space; `basedIn`/`nextDestination` from new CMS fields with defaults "Kuala Lumpur, Malaysia" / "Europe"; `code` uses only name and occupation, uppercase, `<` padding to 30 chars.
- Produces `<Passport data locale labels onContact />`.

- [ ] **Step 1: data tests:** `toTravelWorld(DEFAULT)` gives surname "Noushabadi", given name "Bahman"; code line 1 starts `P<<NOUSHABADI<<BAHMAN<`, has length 30 and no digits; a one-word name puts it in `givenName`; missing fields fall back to defaults, never `undefined`.
- [ ] **Step 2: browser tests:** "passport sits beside the globe, nothing across it" (1440×900: passport rect and globe canvas centre do not overlap; no `.greeting`-style text over the passport, greeting sprites dimmed via `data-greetings-side="away"`); "Persian puts the passport on the right" (fa); "phone shows the passport under the globe with both buttons above the fold" (390×844 and 320×568: `.passport .actions` bottom ≤ viewport height after scrolling the passport top to the header line — the passport is the first thing below the globe); "Get in touch goes to the gate" (click → `#contact` at the header line); "header is near-opaque" (alpha ≥ 0.92); the old `.hero-actions` and `.journey-intro .name` floating over the globe no longer exist; the page has exactly one `h1` (the name inside the passport).
- [ ] **Step 3: FAIL. Step 4: implement** per mockups 1 and 6. **Step 5: PASS, suite green (update old tests that referenced the hero: `site.spec.js`, `journey.spec.js`), commit, push, report.**

### Task 4 (Round 4): Card and tiles — findings 3.1–3.7

**Files:** `ChapterCard.js`, `MetricChips.js`, `ChapterContent.js`, `BoardingPasses.js`, `normalize.js` (`pickTextWithLang`), `globals.css`. Test `tests/journey-fixes-r4.spec.js`. Consumes `close()` (Task 2).

- [ ] **Step 1: tests:** "long card fits between header and screen bottom" (3.1: 1366×768 and 1280×720 SAP card: top ≥ header bottom, bottom ≤ viewport; `data-more-below` when it scrolls; also a CMS stop with 10 bullets); "metrics never show a false value" (3.2: sample every frame for 2 s: CSAT matches `/^80→(8\d|9[0-5])%$/`, tile widths and the 40+ tile height constant; reduced motion → first sample final); "metrics read correctly in Persian" (3.3: `dir="ltr"` on values, "80" left of "95"); "English fallback in Persian is left-to-right" (3.4); "phone card shows the bullet points" (3.5: ≥ 5 visible `li`); "boarding pass stub comes back" (3.6: after 1.5 s); "sheet: drag handle down closes it, swiping never moves the page, sheet within the screen" (3.7).
- [ ] **Step 2: FAIL. Step 3: implement:** card max-height = viewport − header − 16px with internal scroll and a bottom fade on `data-more-below`; MetricChips parse every number in the text and count only the changing one from its start value (80→95), `tabular-nums`, min-width from final text; `pickTextWithLang(value, locale) → { text, lang }` and `dir="ltr" lang="en"` on fallbacks; teaser-bullet rule scoped to `.journey-chapter__panel`; tear class removed on `animationend`; sheet handle pointer drag > 80px → `close()`, `overscroll-behavior: contain`, `touch-action: pan-y`. **Step 4: PASS, commit, push, report.**

### Task 5 (Round 5): Rail — findings 4.1–4.7

**Files:** `ChapterRail.js`, `globals.css`, `Journey.js`. Test `tests/journey-fixes-r5.spec.js`.

- [ ] **Step 1: tests:** "rail buttons never move" (4.1: centres on chapters 0, 1, 4, 7 and on hover/focus, drift ≤ 1px); "long names wrap instead of cutting" (4.2: chapter 4 label `scrollWidth ≤ clientWidth`; a 60-character CMS title wraps to ≤ 2 lines); "one label at a time" (4.3: click 3 then 0, sample 500 ms, never two labels with opacity > 0.1); "phone rail never covers chapter text" (4.4); "phone targets ≥ 44px, no overlap" at 360 and 320 (4.5); "switching to Persian moves the globe at once" (4.6: within 1.5 s); "every rail button has a fixed name" (4.7: `aria-label` "Chapter N: title").
- [ ] **Step 2: FAIL. Step 3: implement:** fixed number column; label absolutely positioned at inline-end, max 14rem, 2 lines, shown for current/hover/focus with a 150 ms cross-fade; phone strip with 44px targets and matching top padding for the chapter flow; re-apply `setLayout` on `dir` change. **Step 4: PASS, commit, push, report.**

### Task 6 (Round 6): About as the passport spread, Skills as visas — removes old About, Skills, confetti, themes

**Files:** Create `src/components/travel/PassportSpread.js`, `src/components/travel/Visas.js`; modify `src/app/page.js`; delete `src/components/About.js`, `ParticleBackground.js`, `ScrollThemeManager.js` and their CSS. Test `tests/travel-r6.spec.js`.

**Interfaces:** Consumes `toTravelWorld(...).record`, `.visas`, `.certifications`, `.passport.photo`; About story from `aboutSlides` (each slide = one holder page; first shown).

- [ ] **Step 1: tests:** "About is a passport spread" (`#about .spread` with two pages; holder page shows the first slide's title and text; travel record rows equal the Journey's visible stops after the intro, each with year and place); "more slides become more holder pages" (3 slides → page-turn control changes the holder text; 1 slide → no control); "Skills are visa stamps" (`#skills .visa` count = skills count; each shows title and description); "certifications are entry stamps" (defaults 3; empty list hides the page's stamps heading); "Persian mirrors the spread" (fa: holder page on the right); "the old design is gone" (no `canvas` from particles, no `[data-theme]` switching on `html`, no `.about-slider`, no `.skills-timeline`; `html` background = night); "no layer overlap" (Round 1's `overlapWith` = 0 for `#about` and `#skills`).
- [ ] **Step 2: FAIL. Step 3: implement** per mockups 2 and 3; the passport opens once (rotateY from closed, 0.6 s) the first time About enters view, none with reduced motion. **Step 4: PASS, commit, push, report.**

### Task 6b (Round 6b): Modern direction and the pinned passport — owner-approved addendum

**Files:** Create `src/components/travel/PinnedPassport.js` (pinned book, scroll-linked leaves), `src/lib/travel/usePointerSheen.js`; modify `Passport.js`, `PassportSpread.js`, `Visas.js`, `page.js`, `SiteHeader.js`, `globals.css`. Test `tests/travel-r6b.spec.js`; update `tests/travel-r6.spec.js`.

**Interfaces:** Produces `#passport[data-spread]` (current spread or page index), anchors `#about` and `#skills` covering their scroll ranges, `--sheen-x/--sheen-y` on `.passport`.

- [ ] **Step 1: tests:** "scrolling turns the passport pages, both ways" (desktop: enter → spread 0; one screen on → spread 1; back → 0); "the passport stays pinned while turning, then the page carries on" (book rect stable during the range; Projects follows); "menu links land on their spread" (About → 0, Skills → 1); "phones turn four single pages"; "reduced motion stacks the spreads without pinning"; "the sheen follows the pointer, not with reduced motion"; "modern look: data page is dark polycarbonate, no serif values"; existing r6 content tests keep passing against the new structure.
- [ ] **Step 2: FAIL. Step 3: implement** per the addendum and modern mockups. **Step 4: PASS, suite green, dev-server run. Step 5: commit, push, report.**

### Task 7 (Round 7): Projects as the departures board, Contact as the gate — removes old Projects styles, Footer and the floating Feedback button

**Files:** Create `src/components/travel/DeparturesBoard.js`, `src/components/travel/Gate.js`, `src/components/travel/Postcard.js` (inline form using the existing EmailJS send from `FeedbackModal.js`, extracted to `src/lib/sendFeedback.js`); modify `page.js`, `AdminLink.js` (moves into the gate footer line); delete `Footer.js`, `Projects.js` and their CSS; the floating Feedback button is removed (the dialog stays, opened by the Journey's last-stop postcard). Test `tests/travel-r7.spec.js`.

**Interfaces:** Produces `sendFeedback({ name, email, message }) → Promise<void>` used by both the inline postcard and the dialog. Consumes `toTravelWorld(...).board`, `.awards`, `.gate`.

- [ ] **Step 1: tests:** "projects are a departures board" (rows = projects; name letters in `.flap span`; status "Live" with a link when `url` set, else "On request"; CMS `status` overrides); "board flips once, not with reduced motion"; "no projects hides the board, no awards hides the lounge"; "the gate has passes, postcard and desks" (passes from `journey.passes` with files; desks link to `linkedin`, `mailto:`, `wa.me`); "postcard sends through EmailJS" (route `api.emailjs.com` fulfilled 200 → success message; 500 → error message that says what to do); "postcard and dialog speak the page language" (finding 7.7: fa labels); "no floating buttons cover text" (finding 5.2: there is no `.floating-btn`; the lock link is in the gate footer); "Persian mirrors the board and gate".
- [ ] **Step 2: FAIL. Step 3: implement** per mockups 4 and 5. **Step 4: PASS, commit, push, report.**

### Task 8 (Round 8): Whole page on every screen, keyboard and accessibility — findings 5.1, 6.1–6.5, 7.3, 7.6

**Files:** `globals.css`, `Journey.js`, `ChapterCard.js`, `page.js`, `SiteHeader.js`, `src/lib/defaultContent.js`. Test `tests/travel-r8.spec.js`.

- [ ] **Step 1: tests:** "landscape phone: nothing collides" (5.1: 844×390 fresh and with a card open: pairwise no overlap among brand, menu button, Lite, language, rail, card close; passport and spread scroll inside if taller); "short laptop fits" (1366×768: passport, spread, board within viewport or scroll inside); "Escape returns focus to a visible control" (6.1); "Tab after Start reaches the visible chapter" (6.2, immediate and delayed); "Tab out of the card does not jump" (6.3); "keys work when the Journey is on screen, not in a dialog" (6.4); "main wraps the page content, skip link lands in it" (6.5); "no sideways scroll at 320 and 390" (7.3); "language menu says Español" (7.6); "reduced motion gives Lite view with every document" (Review Focus 5); "axe: no violations" on every section in en and fa (existing axe helper in `site.spec.js`).
- [ ] **Step 2: FAIL. Step 3: implement.** **Step 4: PASS, commit, push, report.**

### Task 9 (Round 9): Admin fields, then the final independent re-check

**Files:** `src/app/admin/page.js` (new fields in the Journey card: passport surname, given name, based in, next destination; certifications list; per-project status; gate reply-time sentence), `src/lib/journey/defaults.js`, `normalize.js`, `toTravelWorld.js`, README. Test `tests/travel-admin.spec.js`.

- [ ] **Step 1: tests:** `normalizeJourney` keeps and defaults the new fields (data test); admin page ships the new editor fields (chunk contains their ids) and loads without CSP errors; a CMS document with the new fields shows them on the page (served via `serveCms`).
- [ ] **Step 2: FAIL. Step 3: implement**, reusing the editor's `Text`/`List` field components. **Step 4: PASS, suite green.**
- [ ] **Step 5: final check:** dispatch the independent QA reviewer with the findings list and the new design; every finding and every screen of the design is reported fixed or explained. Fix any regression test-first.
- [ ] **Step 6: report to the owner.** After the owner approves: rebuild and commit `out/`, then with the owner's explicit OK push to `main` and give the cPanel steps.

## Findings closed by the redesign itself (tests still prove the new behaviour)

5.2, 5.3 (floating Feedback button removed: Task 7), 5.4, 5.5 (old hero replaced by the passport: Task 3), 5.6 (header: Task 3), 7.1 (skill cards replaced: Task 6), 7.2 (footer icons replaced by desks: Task 7), 7.4 (one background: Task 6), 7.5 (project cards replaced by the board: Task 7), 7.7 (postcard language: Task 7).
