# Couch World

A family climbs down the back of a free couch they found on the curb and has to climb back out.
A vertical jumper for tablets and phones. Three.js + TypeScript, built with Vite.

- Test link: https://lukas411-netizen.github.io/couch-world/ (every push to `main` rebuilds the `gh-pages` branch, see `.github/workflows/pages.yml`; never edit gh-pages by hand)
- Build by hand: `npm ci`, then `VITE_SOLO=1 npm run build`. The game page is `dist/keira.html`
  (the workflow copies it to the site root as `index.html`, with `dist/assets/` minus `workshop-*`).
- Code map and what each round built: `README_SOLO.md`. Handoff for a new Claude thread: `HANDOFF.md`.
- Models live in `public/` (`bob.glb`, `cast/*.glb`); `npm run embed` turns them into `src/*_glb.ts` at every build.
- Saves: every save name gets `cw.` in front (src/store.ts). Never rename a save key.
- Test tools from each round are in `tools/` (Playwright scripts; they expect `npx vite preview --port 4173`).

Moved here on 2026-12-02 from `lukas411-netizen/up-to-no-good` (`/couch-solo/`, commit 1b0c35f).
The build here is byte for byte the same game as that link.
