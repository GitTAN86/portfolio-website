<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Deployment

The live site (https://bahmannoushabadi.me) deploys from `main`: cPanel's Git
Version Control pulls the repo and `.cpanel.yml` copies `out/` to
`public_html`. `out/` is tracked on purpose — every change pushed to `main`
must include a fresh `npm run build`. Do work on a branch, run `npm run lint`,
`npm run build` and `npm test`, then move it to `main`.
