# Bahman Noushabadi – Portfolio

Live: **https://bahmannoushabadi.me**

A multilingual personal portfolio with its own content-management portal and
AI-assisted writing and translation, built as a static Next.js site and
tested automatically for accessibility and regressions.

## Highlights

**Product**
- Five languages (English, Persian, German, Malay, Spanish) switchable in the
  header, including a full right-to-left layout for Persian.
- Animated hero with a world map: greetings in 70 languages fly out from the
  owner's home country, then the name, role and calls to action appear.
- Admin portal (`/admin`) where content is edited, saved as a draft and
  published without touching code, with a change log and rollback; visitor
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

Next.js 16 · React 19 · GSAP · Firebase (Firestore, Auth, Storage) ·
EmailJS · Google Gemini API · Playwright · axe-core · GitHub Actions ·
cPanel (LiteSpeed) behind Cloudflare

## Project structure

```text
src/
  app/
    page.js            Home page (hero, skills, layout, animations)
    layout.js          Metadata, JSON-LD, fonts
    admin/             CMS portal (client-side, Firebase Auth)
    robots.txt, sitemap.js, opengraph-image.jpg
  components/          Header, About slider, Experience, Footer, dialogs…
  lib/                 Firebase setup, CMS fallback content, site facts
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

## Deploy

Deployment is from `main`. cPanel's Git Version Control pulls the repository
and `.cpanel.yml` copies `out/` into `public_html`, so **every change must be
committed together with a fresh `npm run build`** (the `out/` folder is
tracked on purpose). CI checks the build and tests but does not deploy.
