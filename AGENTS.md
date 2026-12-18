<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Deployment

The live site (https://bahmannoushabadi.me) deploys from `main`: cPanel's Git
Version Control pulls the repo and `.cpanel.yml` copies `out/` to
`public_html`. `out/` is tracked on purpose — every change pushed to `main`
must include a fresh build. The site's code is in `site/` (Vite, three.js,
GSAP): work on a branch, run `npm test`, `npm run release` and `npm run e2e`
in `site/`, commit `out/` with the change, then move it to `main`. The Next.js
app in `src/` is the previous site, kept for reference; it is no longer built.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
