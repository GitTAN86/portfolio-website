# Travel world redesign: design

Status: approved by the owner (mockups approved 12 Dec 2026) · Branch: `claude/journey-globe`
Supersedes, for everything below the first chapter: `2026-12-12-journey-design.md` (old hero kept) and the "Other sections" parts of `2026-12-12-journey-fixes-design.md`.
Still in force: the Journey fixes design's one-source-of-truth model, its card, rail, keyboard and screen-size rules, and every issue in `2026-12-12-journey-fixes-findings.md` that still applies to the new page.
Mockups: `docs/superpowers/specs/assets/travel-world/` (six images).

## Why

The owner asked for a full redesign. The shipped Journey replaced only the hero and Experience; the old hero text floated over the globe and the old About, Skills, Projects and Contact sections (slate background, confetti, gradient headings) stayed underneath. The owner chose one continuous "travel world" for the whole page and approved the mockups.

## Goals

- One design and one story from the first screen to the last: night sky, navy and gold, the globe, and cream paper used only for travel documents.
- Nothing of the old design remains on the public page: no confetti, no colour themes per section, no slate sections, no old hero, carousel, skill cards or footer.
- Every piece of text stays editable in the admin, reusing today's fields wherever they exist, so the owner never edits the same fact twice.
- All findings from the three reviews that still apply are fixed, each with a test.
- Works in all five languages (Persian right-to-left), on phones, in landscape, with the keyboard, and in Lite view.

## Non-goals

- No change to the Journey's chapter content, the globe engine or the admin login.
- No new CV files (the owner will supply them later); passes without a file stay hidden as today.
- Story 2 ("Transformation HQ") is dropped from this redesign.

## Anti-goals

- Text written across the globe.
- Two visual languages on one page.
- A screen whose content can only be changed in code.
- Scroll-jacking, or fixes by timer that add state outside `useJourneyState`.

## Approaches considered

- **A. One continuous travel world (chosen).** Hero becomes a passport data page; About and Skills become passport pages; Projects a departures board; Contact the departure gate.
- **B. Journey plus a second 3D scene (Transformation HQ) for the lower sections.** Striking, but two scenes, more weight on phones, and more to maintain. Not chosen.
- **C. Keep the old sections, restyled.** Quickest, but keeps the old structure. Not chosen.

## The page, top to bottom

### 1. Start screen: the passport data page
Replaces the floating hero. A paper passport page docked beside the globe (left on desktop, right in Persian; below the globe on phones), as in mockups 1 and 6.
- Fields, each with an English and Persian label: surname and given name (from `heroName`, split at the last space; editable separately in admin), occupation (`heroTagline`), based in, next destination.
- Actions: Download CV (existing `cvUrl`), Get in touch (scrolls to the gate).
- A decorative passport code line built only from name and occupation (no dates, numbers or nationality).
- "Start the journey" below the passport. The globe shows the greetings only around the globe, never behind the passport.
- `heroHeadline` is no longer shown (the passport replaces it).

### 2. The Journey (unchanged content)
Stops 1–7, rail, cards and globe as now, with the fixes rounds' behaviour.

### 3. About: the passport opens (mockup 2)
An open passport spread on the night sky, the globe faint behind.
- Left page "The holder": photo and story from the first About slide (`aboutSlides[0]`: image, title, text). Further slides, if any, appear as extra holder pages the visitor can turn.
- Right page "Travel record": generated from the Journey stops (year, place, one-line subtitle), so it never needs separate editing.

### 4. Skills: visas (mockup 3)
- Visa stamps: one per skill in the existing `skills` list (title, description); ink colour cycles through four inks.
- Entry stamps: a new admin list `certifications` (name, issuer), defaulting to SAP Generative AI Developer and SAP ABAP Cloud, and the MSc. The owner confirms the exact names.

### 5. Projects: departures board (mockup 4)
- One row per project in `journey.projects` (name, summary, tags, url). Names flip in once when the board first comes into view; reduced motion shows them at once.
- Status: a new optional per-project field; default "Live" with a link when `url` is set, otherwise "On request".
- Awards (`journey.awards`) below as lounge passes.

### 6. Contact: the departure gate (mockup 5)
- Gate sign and headline from the last Journey stop's title.
- Boarding passes (existing `journey.passes`), the postcard (the existing feedback form, inline, same EmailJS sending), and check-in desks for LinkedIn, Email, WhatsApp (existing `linkedin`, `email`, `whatsapp`).
- The reply-time sentence is an admin field; empty by default (the mockup's "two working days" was placeholder).
- A one-line footer under the gate: copyright and the admin lock link.

### Removed from the public page
`ParticleBackground`, `ScrollThemeManager` (one theme now), the old `About` carousel, the Skills section, `Projects` section styles, `Footer`, the floating Feedback button (the postcard and the last stop replace it; the feedback dialog stays reachable from the postcard). The admin lock moves into the footer line. Their CSS is deleted.

## Look

- Colours: night `#060b1e`, atlas blue `#3d7bff`, gold foil `#d9ae5f`, paper `#f2ead9`, ink `#1a2340`, stamp inks oxblood `#9e2f3c`, teal `#1e7f72`, violet `#5b47b8`, navy `#23407e`.
- Type: Space Grotesk (headings, board letters), Outfit (body), Playfair Display (document headings and passport fields), Fira Code (passport code line, years, tags), Vazirmatn (Persian). All already loaded.
- Paper is only for documents (passport, boarding passes, postcard). Everything else sits on the night sky.
- Motion: the globe's flights; the passport opening once when About first comes into view; the board flipping once. No per-section fade-ins.

## Lite view, languages, accessibility

- Lite view keeps the same documents without the globe: passport, the timeline, the passport spread, visas, board, gate.
- Persian: layout mirrors; passport labels show Persian first; English fallback text is marked left-to-right.
- Real headings in order, `<main>` around the page content, every control reachable by keyboard, 44 px targets on phones, contrast AA on paper and on night.

## Admin

New fields in the existing admin, in the matching cards: passport (surname, given name, based in, next destination), certifications list, project status, gate reply-time sentence. All localised like today's fields and saved in the same `content/main` document.

## Delivery

Round by round, as before: tests first, lint, build, full suite, push the branch, screenshots and a "what to try" list; the owner tests on localhost and approves before the next round. Nothing to `main` until the owner approves the last round.

## Open items for the owner (defaults used until answered)

- Exact certification names (default as above).
- Project statuses (default rule above).
- Reply-time sentence (default empty).

## Left to the builder

Component and file layout, exact spacing, animation timings and test helpers, as long as the rules above hold.

## Addendum (14 Dec 2026): modern direction and the pinned passport — approved by the owner

Mockups: `assets/travel-world/modern-1-start.jpg`, `modern-2-about.jpg`, `modern-3-skills.jpg`.

**Look: "modern travel tech", not vintage.** The passport idea stays, drawn as a modern biometric passport:
- Start screen: a dark polycarbonate data page with fine guilloche lines, a holographic sheen that follows the pointer (and drifts slowly with scroll on touch screens), a gold chip, a faint ghost copy of the photo, gold buttons, Space Grotesk for values (no classic serif), small tracked labels like a real data page.
- Passport pages: light, faintly iridescent polycarbonate with guilloche; the travel record is a glowing route line (blue → violet → gold) ending at the next destination; visas are modern stickers with a holographic strip; certifications are seals with a gradient ring.
- Header: the menu in a glass bar, the current section as a gold pill. A subtle star field behind the whole page.
- Reduced motion: no moving sheen; everything else the same.

**The pinned passport (About + Skills as one book).** When the visitor reaches About, the open passport stays in the middle of the screen while they scroll, and scrolling turns its pages; it is never scroll-jacked:
- Wide screens: two spreads, holder | travel record, then visas | entry stamps. One screen of scrolling turns one leaf, scroll-linked both ways.
- Phones: the same four pages one at a time.
- After the last page the page carries on to Projects; the visitor can always scroll straight past.
- The About and Skills menu links land on their spread; the holder's page-turn buttons still work for several About slides.
- Reduced motion, or no scripts: the spreads simply stack in the page, nothing pinned or flipped.
- Persian: the leaf turns the other way.

**Generated images (next step, Gemini Nano Banana Pro via the owner's API credit):** holographic passport cover for the opening, glass-and-gold globe emblem, night airport terminal (Projects), gate window with a plane (Contact), star field, social share image. Text and the live globe stay in code. Prompts: `docs/design/gemini-prompt-pack.md`.
