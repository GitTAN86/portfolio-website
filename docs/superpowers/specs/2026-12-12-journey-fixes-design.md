# Journey fixes: design

Status: for owner approval · Branch: `claude/journey-globe` · Findings: [2026-12-12-journey-fixes-findings.md](2026-12-12-journey-fixes-findings.md)

## Why

The Journey globe shipped to `main` (not yet deployed) with real defects. Three independent reviews found 38 distinct issues. The look and story are strong (concept 9/10, globe 8.5/10); the logic underneath is weak (interaction logic 5/10, scroll sync 5.5/10, landscape 4/10). The owner wants every issue fixed, one area at a time, and wants to test each area on their own computer before the next starts.

## Goals

- Every issue in the findings list is fixed, or recorded as "not a code bug" with the reason the list already gives.
- At rest, the highlighted rail number, the visible chapter, the open card and the globe always agree, after any input: scroll (slow, fast, reversed), rail, keys, pins, nav links, Lite view, reload, rotation, resize, language switch.
- The Journey ends where About begins: nothing of it is visible, clickable or tabbable outside its section.
- Each issue has an automated Playwright test that fails before its fix and passes after.

## Non-goals

- No visual redesign. The globe, card, rail, boarding passes and colours stay as approved.
- No Story 2 work, no CMS schema changes, no admin changes beyond what a fix needs.
- Nothing goes to `main` until the owner approves the last round.

## Anti-goals (fails even if it "works")

- Scroll-jacking: the page must still scroll like a normal page. No snapping, no paged scrolling.
- Patching each symptom with its own timer or flag. A fix that adds a new piece of state that can drift is a regression.
- Hiding a problem behind Lite view.

## Approaches considered

- **A. Keep the design; one source of truth (chosen by the owner).** One small state model decides the current chapter; scroll, rail, card, globe and restore all follow it.
- **B. Simplify: no separate card, chapters expand in place.** Removes whole bug classes, but changes the approved look. Rejected by the owner.
- **C. Patch each finding separately.** Fastest per item, but the four separate states that caused most findings would remain, and new combinations would break again. Rejected.

## Design

### 1. One source of truth: `useJourneyState`

A reducer owns four facts. Nothing else stores them.

| Fact | Meaning |
|---|---|
| `active` | the chapter the visitor is reading (index; persisted as the stop **id**) |
| `target` | where a rail/key/pin/start request is travelling to, or `null` |
| `cardOpen` | whether the detail card for `active` is open |
| `inJourney` | whether the Journey section is on screen |

Events and rules:

- **Scroll position decides `active`**, computed in one function: the chapter whose box crosses the viewport's reading line, re-evaluated on every scroll frame (rAF-throttled) and after every layout change. This replaces the per-chapter `onToggle` callbacks that miss chapters on fast scrolls (findings 2.1).
- **`request(index, {openCard})`** sets `target` and `active`, then scrolls. While `target` is set, scroll updates don't change `active`. Arrival (scroll end, or position reached) clears `target`.
- **Any real user input during travel** (wheel, touch, scroll keys) cancels `target`; the scroll position takes over immediately (2.6). This replaces the 2-second lock timer.
- **The card belongs to one chapter.** If page scrolling (not scrolling inside the card) moves `active` to another chapter, the card closes instead of silently switching (2.5). Scrolling inside the card never moves the page (`overscroll-behavior: contain`).
- **Leaving the Journey** (`inJourney` false) closes the card; the rail and card layer become `inert` and invisible (1.2, 1.3).
- **Home** (brand, nav "Journey") is its own event: close the card, clear `target`, scroll to the very top (1.2, 2.7).
- **Restore by id, never by pixels.** `active`'s stop id is kept in `sessionStorage`; browser scroll restoration is turned off for this page. After reload, Lite view on/off, rotation, resize or language change, the page re-scrolls to that chapter once layout has settled (2.2–2.4, 4.6). If the visitor was above the Journey's first chapter or below it, their section position is restored instead.

### 2. The Journey's edge

The sticky globe and rail layers use `margin-bottom: -100vh`, which lets them stick for one screen past the section. They move into a wrapper that ends with the last chapter, so they stop exactly where About begins (1.1). The colour seam between the navy Journey and the slate sections gets a short gradient (7.4).

### 3. Card and tiles

- The card's height is bounded by the space between the header and the floating buttons; it scrolls inside with a visible fade at the bottom when more is below (3.1).
- Metric tiles reserve their final width and count only the number that changes, so "80→95%" never shows a false value; reduced motion shows final values (3.2). Metrics are wrapped as left-to-right text in right-to-left languages (3.3).
- Any text that falls back to English inside a right-to-left page is marked as left-to-right, so punctuation sits correctly (3.4).
- The CSS rule that hides teaser bullets no longer matches the card (3.5). The boarding-pass tear resets after its animation (3.6).
- Phone sheet: dragging its handle down closes it; it never moves the page; it is bounded to the screen (3.7).

### 4. Rail

Numbers sit in a fixed column; the label is drawn beside the column, so buttons never move (4.1). Labels wrap to two lines instead of cutting mid-word (4.2), only the active label shows (4.3), and every button has a fixed accessible name (4.7). On phones the rail is a strip with 44 px targets that never covers chapter text (4.4, 4.5).

### 5. Screen sizes and floating buttons

Layout chooses compact mode by height as well as width, so landscape phones get a compact header and rail (5.1). The Feedback and lock buttons shrink to icons on small screens, sections reserve space for them, and they sit under any dialog backdrop and hide while the card is open (5.2, 5.3). The hero gets a soft scrim behind the text and the greetings dim behind it (5.4); hero spacing tightens below 375 px so the buttons fit above the fold (5.5). The header becomes near-opaque (5.6).

### 6. Keyboard and accessibility

Closing a card returns focus to the current chapter's rail button, which is on screen (6.1). "Start the journey" and arrow keys move focus to the new chapter's panel, so the next Tab reaches its actions (6.2). Tab out of the card goes to the next logical control without scrolling to the top (6.3). Arrow and digit keys work while the Journey is on screen and focus is not in a form field or dialog (6.4). `<main>` wraps the page content and holds the skip-link target (6.5).

### 7. Other sections

Skill cards reveal when already on screen (7.1); footer icons keep a 1:1 shape (7.2); sideways overflow and the footer gap are removed (7.3); project titles get padding (7.5); "Español" (7.6); the Feedback button and dialog use the page language (7.7).

## Delivery: seven rounds, owner tests each

Each round: write the failing tests, fix, run lint + build + the full suite, push `claude/journey-globe`, send screenshots and a short list of what to try. The owner runs `git pull` and `npm run dev` and confirms before the next round starts.

1. The Journey's edge (findings area 1)
2. One source of truth (area 2)
3. Card and tiles (area 3)
4. Rail (area 4)
5. Screen sizes and floating buttons (area 5)
6. Keyboard and accessibility (area 6)
7. Other sections and polish (area 7), then the independent reviewer re-runs its checks against all 38 issues

After round 7 and the owner's approval: rebuild `out/`, then `main` and the cPanel deploy.

## Left to the builder

Exact reducer shape and file layout, the reading-line position, animation timings, and test helpers, as long as the rules above hold and existing tests keep passing.
