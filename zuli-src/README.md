# Zuli (React)

React + Tailwind v4 + shadcn/ui (Radix) app, built with Vite to static files. Live at https://wills.im/zuli/.

- Source: this folder (`zuli-src/`). It is excluded from the GitHub Pages artifact (see `.github/workflows/static.yml`), so it is not served on wills.im.
- Built output: `../zuli/` (committed; Pages serves it at `/zuli/`, base `/zuli/`).
- Landing example: `../zuli/landing/` is hand-written static HTML, not part of this build.
- Build: `npm ci && npm run build`. Vite writes to `dist/` (staging, not committed), then `scripts/publish.mjs` replaces `../zuli/` with `dist/` while keeping `../zuli/landing/`. Never point Vite's `outDir` at `../zuli` with `emptyOutDir: true`, as that would delete the landing page.
- Routing: hash routes (`#/search?q=`, `#/company/09446231/<slug>`, `#/pdf/<number>`), so deep links work on Pages without rewrites. `/zuli/pdf/` redirects to `#/pdf`.
- Data layer: `src/legacy/` is the unchanged normalise.js, charts.js and enums.js from the original plain-JS Zuli (archived in tag `zuli-archive-2026-11-29`).
- Storage: same localStorage keys as the earlier builds (`prosper.key.ch`, `prosper.saved`, `prosper.viewed`, ...), so a saved key carries over on wills.im.
- Previous paths `/pson/zuli`, `/pson/zulireact`, `/pson/zulireact/2` and their sources were removed on 29 Nov 2026; see tag `zuli-archive-2026-11-29`.
