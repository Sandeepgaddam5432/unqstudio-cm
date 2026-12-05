# HANDOFF

**State:** v3.10.0 — Security hardening + craft-floor polish on top of v3.9.0: publish leak gate wired into git push/static deploy/ZIP export (`.env*` excluded, hard secrets block with file:line findings), Supabase scaffold refuses service_role/`sb_secret_` keys, CORS proxy rejects no-Origin callers, caret-color + placeholder contrast fixed. Gates: tsc ✓ · eslint ✓ · vitest 59 files / 718 tests ✓ · verify:docs ✓ · build ✓. Roadmap tally unchanged: 6 VERIFIED · 22 PARTIAL · 9 MISSING · 4 TRACK-B (`DOCS/10` §6). Next: Milestone C — `ask_user` card, `/.unq/rules.md`, Project Brain in context (no version reserved).
**Run everything:** `npm run verify:docs && npx tsc --noEmit && npm run lint && npm test && npm run build && npm run e2e`.
**E2E environment:** needs `npx playwright install chromium` and the system libs (libnss3, libnspr4, libatk1.0-0, libatk-bridge2.0-0, libgbm1, libxkbcommon0, libasound2, libxi6, …). Without root, unpack the `.deb`s into a folder and export `LD_LIBRARY_PATH`.
**Optional deployment config:** `VITE_SITE_URL` (custom domain; default https://unqstudio-cm.pages.dev), `VITE_GOOGLE_CLIENT_ID`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` (see `DOCS/05-AUTH-SEO-DEPLOY.md`).
**Next:** v3.7.0 — wire native tool calling + bundle/emit the TypeScript worker chunk + CodeMirror squiggles + auto-run verify + `✓ Verified` receipt (see `DOCS/10` §7). Known: `isDestructiveSql` does not exist yet; the production build emits no `typecheckWorker` chunk.

## Handoff — v3.3.0
- Mobile shell = `ui/primitives/SwipePager.tsx` (+ `pagerPhysics.ts`). Floating CTAs must read `usePaneActive()`. Never use `position: fixed` for pane headers; use `absolute`/`sticky` inside the pane.
- Sheets that need their own scroller use `BottomSheet fill` (`Dropdown sheetFill`); everything else keeps the default scrolling body. Dismiss-drag rule lives in `BottomSheet` (handle, or downward >12px started at scrollTop<=0).
- Custom providers: `viaProxy` on `CustomProvider`/`ProviderDef`; `pickFetch(viaProxy)` chooses the transport. Deploy `functions/api/proxy.ts` with the Pages project (no env vars needed). Optional follow-up: rate-limit by IP with a Pages KV/Turnstile if abuse appears.
- 3.3.1: both former e2e failures were fixed (test bugs, see DOCS/06 ADR-3.3.1-1). `E2E_ONLY=<section substring> npm run e2e` runs one section. `verify:docs` now inspects `git status` — edit the docs in the same working tree as the code.
