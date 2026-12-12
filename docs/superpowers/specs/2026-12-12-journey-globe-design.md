# The Journey — 3D globe story for bahmannoushabadi.me

Status: draft for approval · Branch: `claude/journey-globe` · First of two
redesigns (the second, "Transformation HQ", comes after this ships).

## 1. Intent

Turn the portfolio from a page you read into a story you travel. Bahman's
career is an international one: a Computer Science degree in Chalus, Iran,
a move to Kuala Lumpur in November 2011, a UK-linked MSc, and nine years
growing one SAP account from a single 8-person team into 40+ people
serving APJ and EMEA, ending in an AI-builder chapter and an open door to
Europe. The site tells that story on a real-time 3D globe: the camera flies
from place to place, and visitors **discover** experience, skills, projects
and the CVs by clicking places and objects along the route.

**Who it is for.** Recruiters and hiring managers for two kinds of role:
operations/management (SAP, B2B support, transformation) and AI
transformation/automation. Both must find the facts fast; the AI audience
should also see the craft in how the site is built.

**Why.** The site is itself a resume item ("AI and frontend techniques").
A memorable, technically strong story makes the profile stand out, while
the plain facts stay one click away.

## 2. Goals

1. A cinematic, interactive globe journey through the real timeline (§4).
2. Every fact shown is editable in the admin portal, in all enabled
   languages, with the existing Gemini auto-translate (owner requirement).
3. Two downloadable CVs presented as "boarding passes": Operations &
   Leadership, and AI Transformation; each uploaded and labelled in admin.
4. Discoverable details: clicking a stop opens its chapter card; skills are
   "passport stamps"; contact is "send a postcard".
5. Works in English, Persian (right-to-left), German, Malay, Spanish.
6. A "Lite" mode (the current clean page, restyled) used automatically on
   low-power devices, without WebGL, or with reduced motion; also a button.
7. Keeps everything that passes today: WCAG 2.2 AA axe scan, keyboard use,
   reduced motion, CSP, the 34 tests, CI.

## 3. Non-goals and anti-goals

- **Not** a copy of the reference video (night desk room). Only the idea is
  borrowed: a story, and information revealed by clicking places.
- **No server.** Static export on cPanel stays. The visitor AI chat is
  parked until a server exists.
- **No paid or downloaded 3D models** for this phase; the globe is built in
  code.
- Anti-goals (a failure even if it "works"):
  - A recruiter can't find job titles, dates or the CV within ~10 seconds.
  - Facts on the site contradict the CVs (all facts come from the CMS).
  - Phones stutter, overheat, or show a blank canvas.
  - Text exists only inside WebGL (invisible to Google and screen readers).

## 4. The story (default content, all editable)

| # | Stop (globe) | Chapter |
|---|---|---|
| 0 | Night Earth, Iran glowing | Intro: name, role, "Start the journey"; greetings burst from Iran (reuses the 70 greetings) |
| 1 | Chalus, Iran | 2007–2011 · BSc Computer Science, Tabarestan University |
| 2 | Flight Iran → Kuala Lumpur | Nov 2011 · The move |
| 3 | Kuala Lumpur (+ arc to Stoke-on-Trent, UK) | 2012–2016 · MSc Software Engineering, APU with dual award from Staffordshire University (classes 2012–2014, thesis 2016) |
| 4 | Kuala Lumpur | May 2013–Mar 2017 · Singtel mobile support (Sodung Sdn Bhd), working while studying |
| 5 | Kuala Lumpur, arcs to APJ and EMEA markets | Apr 2017 → today · One SAP Store account, three company names (SellbyTel 2017 → Webhelp 2018 → Concentrix 2024); Specialist → Senior Specialist (Feb 2018) → Team Leader (Nov 2022) → Associate Manager (Jul 2024). Badge on the pin changes at each merger; arcs multiply as scope grows (8 → 40+ people, APJ then EMEA). Key numbers count up: CSAT 80→95%, onboarding −45%, chatbot −35% chat workload |
| 6 | Kuala Lumpur, "AI lab" | 2026 · ChapterVerve, Job Agent, DocForge; SAP Generative AI and ABAP Cloud certifications; awards (Elite Champion 2025, Best Manager of the Quarter 2024) |
| 7 | Flight toward Europe | Next destination: Europe · open to relocation · "your team?" → boarding passes (CV downloads) + postcard (contact) |

Each stop can be hidden in admin; new stops can be added (any city,
lat/long picked from a list or typed).

## 5. Experience

**Desktop.**
- Full-screen dark globe (dotted land, glowing atmosphere, slow drift).
  Pointer tilts it slightly (parallax); drag rotates it; it eases back.
- The journey advances by **scroll** (each chapter is a scroll step that
  flies the camera, GSAP-driven) **or** by clicking the chapter rail
  (numbered dots with labels) **or** keys ←/→, 1–8.
- At each stop: a pulsing pin, a short headline over the globe, and a glass
  **chapter card** (title, place, dates, 2–4 highlights, "More" expands all
  bullets). Arcs animate between stops; flights leave a light trail.
- Clickable extras on the globe (also reachable from the card):
  passport stamps (skills), company badge (merger history), metric chips.
- Final stop: two boarding passes slide up (tear-off animation on click,
  then the CV downloads), and a postcard opens the contact form/links.
- After the journey, the page continues into normal sections (About,
  Skills, Projects, Contact), restyled to match, for skimmers and SEO.

**Phones.** Same story, lighter: lower globe detail, no pointer parallax
(optional gyro tilt on supported devices after a tap), chapter cards as a
bottom sheet, swipe or scroll between chapters.

**Lite mode.** Chosen automatically when WebGL is unavailable, the device
is weak (heuristic: `deviceMemory <= 2` or low hardware concurrency, or a
slow first frame), or `prefers-reduced-motion`; also a header toggle that
is remembered. Lite shows the timeline as a vertical, styled list with a
static map illustration — same content, no WebGL.

**Header.** Name · Journey · About · Skills · Projects · Contact ·
language · Lite toggle. Skip link stays.

## 6. Content model and admin

New CMS object `journey` (published with the rest of `content/main`):

```
journey: {
  enabled: boolean,
  intro:   { title: L, subtitle: L, cta: L },
  stops: [{
    id, visible: boolean,
    place: L, lat: number, lng: number,
    dates: L, title: L, organisation: L,
    summary: L, highlights: [L], metrics: [{ label: L, value: string }],
    badges: [{ name: string, year: string }],      // e.g. SellbyTel 2017
    arcsTo: [{ label: string, lat, lng }],         // reach arcs
    kind: "study" | "move" | "work" | "ai" | "next"
  }],
  stamps:   [{ label: L, icon: string }],          // skills as stamps
  passes:   [{ label: L, fileUrl: string, visible: boolean }],  // CVs
  awards:   { visible: boolean, items: [{ title: L, year: string }] },
  projects: { visible: boolean, items: [{ name, url, summary: L, tags: [string] }] }
}
```
`L` = the existing multilingual shape `{ en, fa, de, ms, es }`.

Admin: a new **Journey** panel in the Content tab with the same patterns
as today (localized inputs with ✨ Auto-Translate, show/hide switches,
reorder up/down, add/remove stop, CV upload to Firebase Storage per pass).
`defaultContent.js` gains the §4 story so the site works without the CMS.

## 7. Approaches considered

- **A. three.js + GSAP + scroll-driven chapters — chosen.** Hand-built
  globe; one animation system; full control of size and performance;
  shows WebGL skill.
- B. React Three Fiber: faster to write, ~250 KB more and another
  dependency layer to keep in step with React 19/Next 16.
- C. CSS 3D + d3-geo: lightest, but no real lighting/depth; not the
  "wow" asked for.

## 8. Technical constraints and decisions

- Next.js 16 static export, client component for the scene; three.js is
  **dynamically imported after first paint**; the HTML (name, chapters)
  renders first so LCP and SEO don't wait for WebGL.
- Land: an equirectangular land mask generated once at build time from
  public-domain Natural Earth data, shipped as a small image (~50–100 KB);
  rendered as instanced dots. No runtime map download.
- Budget: three.js + scene code ≤ ~180 KB gzipped; ≤ 2 draw-heavy effects;
  device pixel ratio capped (1.5 desktop, 1.25 phone); rendering pauses
  when the tab is hidden or the globe is off-screen.
- Accessibility: the canvas is decorative (`aria-hidden`); every chapter
  exists in the DOM as an ordered list with headings; pins and rail are
  real buttons; focus moves to the opened card; Escape closes it;
  RTL mirrors the rail and cards (the globe itself doesn't mirror).
- CSP: no new outside hosts (three.js is bundled). Fonts unchanged.
- Old pieces retired: the flat WorldMapSVG hero, the word-cloud positions
  (greetings are reused on the globe), the particle background on the
  journey (kept in Lite if it still fits).

## 9. Testing

Extend the Playwright suite: journey renders chapter content in the DOM;
rail, keyboard and click open the right card; the boarding pass links to
the CV URL; Lite mode on reduced motion and when WebGL is disabled (stub
`getContext`); Persian sets RTL on cards; axe WCAG 2.2 AA in both modes;
no console errors or CSP blocks; a performance smoke check (first chapter
visible < 3 s on the test machine). Existing tests updated where markup
changes. Unit tests for data helpers (lat/long → 3D, arc paths, content
normalisation).

## 10. Delivery

On `claude/journey-globe`, in steps that each build and pass tests:
1. Content model + defaults + Lite timeline (works without WebGL).
2. Globe scene: Earth, pins, arcs, camera flights, scroll/rail/keys.
3. Chapter cards, stamps, badges, metrics, boarding passes, postcard.
4. Admin Journey panel (+ CV uploads, auto-translate).
5. Polish: phones, RTL, performance, reduced motion, tests, README.
Then build `out/`, merge to `main`, deploy via cPanel.

## 11. Left to the builder

Exact visual styling (colours within the current dark theme, type
scale), easing curves and timings, arc heights, greeting placement on the
globe, the low-power heuristic thresholds, and component/file structure —
within the constraints above.

## 12. Calls made without asking (owner may change any)

- Associate Manager since **July 2024**; team **40+**; awards and AI
  projects shown (each switchable in admin).
- Journey **replaces** the current hero and the Experience section; About,
  Skills and Contact remain as normal sections after it, plus a new
  Projects section.
- Scroll *and* click both drive the story (scroll for flow, click for
  discovery).
