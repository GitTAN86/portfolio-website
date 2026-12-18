# Bahman Noushabadi – Portfolio

Live: **https://bahmannoushabadi.me**

A multilingual personal portfolio with its own content-management portal and
AI-assisted writing and translation, built as a static Next.js site and
tested automatically for accessibility and regressions.

## Highlights

**Product**
- Five languages (English, Persian, German, Malay, Spanish) switchable in the
  header, including a full right-to-left layout for Persian.
- **The Journey**: the career told as a trip on a real-time 3D globe
  (three.js). Scroll, the chapter rail, a globe pin or the keyboard (arrows,
  0–9; mirrored in Persian) fly the camera from Chalus to Kuala Lumpur, out
  along arcs to the APJ and EMEA markets, and on towards Europe. Chapters
  open into cards with merger badges, count-up metrics and skills as
  passport stamps; the last stop hands out the CVs as boarding passes and a
  postcard opens the contact form.
- One **travel world** for the whole page: the start screen is a passport
  data page beside the globe; About and Skills are one open passport whose
  pages turn as you scroll (holder pages, travel record, visas, hand-stamped
  entry stamps for certifications; content flows onto more pages, never
  scrolls inside a page); Projects is an airport departures board with
  split-flap names; Contact is the departure gate with boarding passes, an
  inline postcard form and check-in desks. Night-airport scenes and the
  link-preview card were made with Gemini (see `docs/design/gemini-prompt-pack.md`).
- A **Lite** timeline with the same content and no WebGL, chosen
  automatically for reduced motion, weak devices, missing or lost WebGL,
  and switchable in the header.
- Admin portal (`/admin`) where content is edited, saved as a draft and
  published without touching code, with a change log and rollback; a
  Journey editor for every stop (places, coordinates, text, bullets,
  metrics, badges, arcs), the passport fields (surname, given name, based
  in, next destination), certifications, the CV boarding passes (PDF
  upload), stamps, projects (with an optional status) and awards, and the
  gate's reply-time sentence; visitor
  stats and feedback inbox with CSV/XLSX export; role-based access (super
  admin, content manager).

**AI features (admin portal)**
- **Auto-translate**: one click localises English copy into every enabled
  language with Google Gemini. The prompt asks for professional tech-industry
  localisation (not word-for-word), keeps HTML intact, and returns strict
  JSON that is parsed straight into the multilingual content model.
- **AI Copilot**: rewrite, shorten or follow a custom instruction on any
  text field, with the result previewed before it is applied.
- The Gemini key is entered by the admin and kept only in their browser.

**Engineering**
- Next.js 16 App Router with `output: 'export'`: a fully static site that
  reads its content from Firestore at runtime and falls back to built-in
  content if the CMS is unreachable.
- The globe is plain three.js loaded with `import()` after first paint
  (≈136 KB gzipped, budget 180 KB, checked in CI): a dotted Earth sampled
  from a Natural Earth land mask (`npm run land-mask`), fresnel atmosphere,
  great-circle arcs, capped pixel ratio, and a render loop that pauses when
  the globe is off screen or the tab is hidden. All chapter text stays in
  the HTML for screen readers and search engines; the canvas is decorative.
- GSAP + ScrollTrigger animations that respect `prefers-reduced-motion`.
- Accessibility to WCAG 2.2 AA: semantic landmarks, skip link, labelled
  controls, native `<dialog>`, 24px touch targets, visible focus, contrast.
- SEO and sharing: metadata API, canonical URL, Open Graph/Twitter cards
  with a generated share image, schema.org `Person` JSON-LD, robots and
  sitemap; the admin portal is `noindex`.
- Security headers via `.htaccess`: a Content-Security-Policy listing only
  the services in use, HSTS, `nosniff`, referrer and permissions policies,
  clickjacking protection; anonymous visit tracking (no IPs or geolocation).
- CI on every push and pull request (GitHub Actions): lint, build and a
  Playwright end-to-end suite on desktop and phone sizes that includes an
  axe-core WCAG 2.2 AA scan and runs under the production CSP.

## Tech stack

Next.js 16 · React 19 · three.js · GSAP · Firebase (Firestore, Auth, Storage) ·
EmailJS · Google Gemini API · Playwright · axe-core · GitHub Actions ·
cPanel (LiteSpeed) behind Cloudflare

## Project structure

```text
src/
  app/
    page.js            Home page (journey, passport, departures board, gate)
    layout.js          Metadata, JSON-LD, fonts
    admin/             CMS portal (client-side, Firebase Auth)
    robots.txt, sitemap.js, opengraph-image.jpg
  components/          Header, feedback dialog, visit counter…
    journey/           The Journey: chapters, rail, card, Lite, globe/
    travel/            Passport, pinned passport book, departures board, gate
    admin/             Journey editor
  lib/                 Firebase setup, CMS fallback content, site facts
    journey/           Journey content model, defaults, globe maths
    travel/            toTravelWorld: passport, pages, board, gate from the CMS
scripts/               Land-mask generator for the globe
public/journey/        Land mask image
public/images/travel/  Night-airport scenes (WebP, desktop and phone)
public/.htaccess       Security and caching headers for the live host
tests/                 Playwright end-to-end and accessibility tests
firestore.rules        Recommended Firestore security rules (see SECURITY.md)
out/                   Built static site, deployed by cPanel (.cpanel.yml)
```

## Develop

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint
npm run build      # writes the static site to out/
npm test           # Playwright tests against out/ (run build first)
```

First run of the tests on a new machine: `npx playwright install chromium`.

## The current site

The live site is now the one-line film in `site/`: a scroll-driven story over
a real NASA Earth in five languages (`/`, `/de/`, `/es/`, `/ms/`, `/fa/`), with
its own admin at `/admin/` that saves to Firestore (`content/line`). See
`site/` for the code; the Next.js app below is the previous site, kept for
reference and no longer deployed.

```bash
cd site
npm ci
npm run dev        # http://localhost:5173
npm test           # camera path and translations
npm run release    # build and copy into ../out/
npm run e2e        # browser tests against ../out/ under the live CSP
```

## Deploy

Deployment is from `main`. cPanel's Git Version Control pulls the repository
and `.cpanel.yml` copies `out/` into `public_html`, so **every change must be
committed together with a fresh `npm run build`** (the `out/` folder is
tracked on purpose). CI checks the build and tests but does not deploy.
