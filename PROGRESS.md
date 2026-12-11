# PROGRESS — UnQStudio v3.10.0

| Milestone | Status |
|---|---|
| V2.1-M1 Zero-leak branding + 4-source Model Catalog | ✅ done |
| V2.1-M2 Zero-broken-icon system + model family icons | ✅ done |
| V2.1-M3 Custom Providers (4 wire protocols) | ✅ done |
| V2.1-M4 Windowed picker + categorised Settings | ✅ done |
| V2.1-M5 Auto-Heal + inline ⌘K edit + Symbol Map | ✅ done |
| V2.1-M6 VITE_SITE_URL + doc gaps + verify-docs | ✅ done |
| V2.1-M7 E2E (68 checks) + audit doc | ✅ done |
| V3.0-M1 Native mobile shell, BottomSheet, PWA, visual elevation | ✅ done |
| V3.0-M2 Lovable Home, sidebar drawer, live thumbnails | ✅ done |
| V3.0-M3 Version cards, build activity, follow-ups, picker keyboard nav | ✅ done |
| V3.0-M4 Preview toolbar, route bar, visual inspector (desktop popover / mobile sheet) | ✅ done |
| V3.0-M5 Project Settings hub, Knowledge, Publish sheet + QR + SEO | ✅ done |
| V3.0-M6 Multi-step agent loop + symbol/dependency graph | ✅ done |
| V3.0-M7 Doc sync, 106-check Chromium E2E, visual QA, release 3.0.0 | ✅ done |
| V3.1-M1 OKLCH depth, Geist, shadows, SVG Aurora + backgrounds | ✅ done |
| V3.1-M2 Mobile nav pill, launchpad, Projects/Chats views, skeletons | ✅ done |
| V3.1-M3 Swipe workspace, preview bar, inset canvas, chat polish | ✅ done |
| V3.1-M4 Timeline | + Changes inspector, inline version cards | ✅ done |
| V3.1-M5 Account menu, preferences, connectors hub, workspace settings | ✅ done |
| V3.1-M6 Docs, 147-check Chromium E2E, visual QA, release 3.1.0 | ✅ done |
| V3.2-M1 Glass theme, custom SelectSheet, Color Studio, haptics opt-in | ✅ done |
| V3.2-M2 Model picker redesign, full-colour brand icons, full-sheet swipe-to-dismiss | ✅ done |
| V3.2-M3 Mobile swipe shell (Home⇄Projects⇄Chats), real iframe template previews | ✅ done |
| V3.2-M4 Leak-proof message parser, 2-row composer, / skills picker, voice input | ✅ done |
| V3.2-M5 Full-colour Connectors Hub, custom connectors, Supabase full-stack engine | ✅ done |
| V3.8 Premium UI/UX overhaul — signature gradient system, organized sidebar/workspace chrome, upgraded primitives, staggered motion | ✅ done |
| V3.9 Resizable panels + provider/model organization — grip handles on every split, drag-width sidebar/theme panel, provider-labelled picker, bare composer | ✅ done |
| V3.10 Security hardening + craft-floor polish — publish leak gate (git/static/zip), Supabase service-key guard, proxy Origin requirement, caret/placeholder contrast | ✅ done |
| Milestone C immediate handoff tranche — interactive ask_user, persistent rules + Project Knowledge sync, Project Brain context ranking | ✅ done (unversioned) |
| Whole-app UI craft pass (presentation-only; 3.10.0 unchanged) | ✅ implementation and runnable gates complete — Tasks 1–7 done; browser QA remains environment-limited because Chromium is unavailable |
| Unversioned accessibility + landing/list continuation (3.10.0 unchanged) | ✅ skip/focus/keyboard/form associations, accessible project/chat controls, Home/Projects/Chats hierarchy; 62 files / 752 tests + typecheck, lint, docs and build pass; Chromium unavailable |
| Unversioned Sprint 1 — Blueprint + 5 Studio Panels + 19 AI Agent Tools (branch `gemini`, 3.10.0 unchanged) | ✅ `DOCS/11-NEXT-LEVEL-BLUEPRINT.md`, PackageManager, per-hunk DiffViewer, A11yAudit, SchemaDesigner, EnvEditor, and 7 new AI agent tools (19 total); 63 files / 767 tests + verify:docs, tsc, lint, vite build pass; Chromium E2E unavailable |

Historical Milestone C handoff gates: `verify:docs` · `tsc --noEmit` · `eslint src` · Vitest 61 files / 729 tests · production build (catalog fetch skipped; committed snapshot used). Chromium E2E and live-LLM runs were not performed for that tranche. Unit tests need Node ≥ 22.

## Current branch — whole-app UI craft pass (v3.10.0)
- [x] Task 1 shared visual language and primitives: solid semantic accents, solid non-overlay surfaces, reduced ambient/glow/lift/entrance effects, accessible named desktop dialogs.
- [x] Task 2 Home/navigation refinements: one Home composer, template/import paths retained, compact Projects/Chats empty guidance; focused suite passed (4 files / 21 tests). `verify:docs`, typecheck, lint, full suite (61 files / 739 tests), and production build passed; browser QA remains environment-limited.
- [x] Task 3 Chat/composer/activity/recovery hierarchy: one solid accent Send, separate Queue/Stop, retained all composer/recovery/setup/clarification actions and honest receipts; focused suite passed (7 files / 52 tests). `verify:docs`, typecheck, lint, full suite (61 files / 741 tests), and production build passed; browser QA remains environment-limited.
- [x] Task 4 Workspace/Preview/Code: solid grouped browser chrome, retained overflow utilities, accessible preview states, mobile pane and Code navigation, reachable narrow-width Code actions. Focused suite passed (3 files / 32 tests); `verify:docs`, typecheck, lint, full suite (61 files / 742 tests), and production build passed. Chromium QA remains environment-limited.
- [x] Task 5 Settings/account/connectors/onboarding/vault/Project Settings: solid neutral panels, semantic actions, responsive controls, and accessible feedback; all flows and Project Rules behavior preserved. Focused suite passed (2 files / 22 tests); `verify:docs`, typecheck, lint, full suite (61 files / 743 tests), and production build passed (catalog sync skipped; committed snapshot retained). Chromium/E2E remains environment-limited.
- [x] Task 6 Publish/Share and Command Palette presentation polish; all existing tabs, SEO/QR, deploy/export/database actions, keyboard shortcuts, search and command behavior retained. Focused regressions passed (5 files / 34 tests); `npm run docs:map` and `npm run verify:docs` passed.
- [x] Task 7 cross-surface regression and final runnable gates: added `whole-app-polish` Playwright coverage to `scripts/e2e.mjs`; `verify:docs`, typecheck, lint, full suite (62 files / 746 tests), and production build passed (catalog sync skipped; committed snapshot retained). `npx playwright install --list` found no browser executable and an earlier Chromium download failed with `ECONNRESET`; E2E/visual QA was skipped and is not claimed.
- Historical pre-polish baseline after lockfile-only dependency restore: Vitest 61 files / 729 tests passed.

## Unversioned continuation — keyboard access + landing/list hierarchy (2026-12-07)
- [x] Hash-router-safe skip-to-main navigation, one main landmark, higher-contrast shared focus rings, and reduced-motion-aware skip-link transition.
- [x] Reusable roving arrow/Home/End behavior and selected-only tab stops for shared tabs/segmented controls, Settings, ModelPicker, provider/connector filters, Appearance swatches, and custom-provider single-choice groups.
- [x] Associate visible form labels with fields; expose separate named project/chat open and action buttons; refine desktop/mobile Home and Projects/Chats hierarchy. Add regressions for keyboard navigation, labels, Settings tabs, connector filters, and project/chat opening.
- [x] Final runnable gates: typecheck, lint, Vitest 62 files / 752 tests, `verify:docs`, production build (catalog sync skipped; committed snapshot retained).
- [ ] Chromium visual/E2E QA remains environment-limited: `npx playwright install --list` found no installed browser executable; no browser result is claimed.

## v3.3.0 — True Lovable mobile UX (M1–M6)
- [x] M1 single-viewport Home + one FAB per tab · [x] M2 SwipePager + springs · [x] M3 model selector overhaul · [x] M4 Home→Chat fix, hammer removed · [x] M5 CORS proxy + URL normalisation · [x] M6 e2e (CDP touch) + docs/screenshots.
- Gates: verify:docs · tsc · lint · vitest · build green. e2e at 3.3.0 was 173/175 (desktop "Project settings" click, OKLCH ladder #7) — both fixed in 3.3.1.

## v3.3.1 — Phase 0 ground-truth audit
- [x] Real baseline (verify:docs, tsc, lint, 42 files/573 tests, build, e2e 182/182) · [x] stale headers fixed · [x] verify:docs v2 (version consistency + strict git-diff doc-sync) · [x] AGENTS/CLAUDE micro-change + anti-hallucination law · [x] e2e baseline fixed. See `DOCS/08` audit table.

## v3.4.0 — Phase 1 resilient streaming
- [x] watchdog + auto-continuation + stitching + salvage + locks + abort (core, **unit-tested**: `resilientStream.test.ts`, 296 AI-engine tests green) · [x] store `recover` + `RecoveryCard` + live status (type-checked, built; **no Chromium e2e for the recovery card yet → PARTIAL**) · [x] patch-first prompt rules.

## v3.5.0 — Phase 2
- [x] tools.ts (unit-tested) · [x] tsCheck + lazy worker (core unit-tested, NOT wired) · [x] bridge network + audit (jsdom-tested) + Network tab · [x] verifyLoop receipts (unit-tested, NOT wired into UI) · [ ] native tool calls on the wire · [ ] CodeMirror squiggles · [ ] vision screenshot auto-verify.

## v3.6.0 — Phase 3/5 core logic
- [x] leakScanner · hunkDiff · projectBrain · npmSearch · a11yChecks · erd (all unit-tested) · [ ] every UI surface for them (MISSING) · [ ] share function / deploy history / insights (MISSING) · [ ] Phase 4 redesign (MISSING).
| v3.6.1 100x master roadmap (`DOCS/10`) + doc cleanup | ✅ done (docs only; no capability status changed) |

## v3.10.0 — Security hardening (publish leak gate) + craft-floor polish
- [x] **Publish leak gate wired** (`src/core/security/leakScanner.ts` `assertNoLeaks`/`isEnvFile`, previously dead code): `snapshotToDeployFiles` (GitHub/GitLab push) excludes `.env*` (except `.env.example`) and throws on blocking secrets; `staticSiteFiles` (Netlify/Vercel/Cloudflare) scans source + compiled html (catches inlined `VITE_*` secrets); `exportZip` (ZIP download/export) excludes `.env*` and blocks on hard secrets. Gate errors surface in the existing publish logs/toasts.
- [x] **Supabase scaffold guard**: `fullstackScaffold` now calls `clientSnippetSafe` before writing `/.env`; `clientSnippetSafe` also rejects `sb_secret_` keys (not just `service_role` JWTs)
- [x] **Proxy**: requests without an `Origin` header are rejected (403) — the app always sends one; edge rate limiting remains a deployment-side `needs_validation` item
- [x] **Craft-floor browser surfaces** (impeccable audit): `caret-color` themed from the accent; placeholders raised from `--fg-quaternary` (~2–3:1) to `--fg-tertiary` (≥4.5:1) on Field/CommandPalette/ModelPicker/InlineEdit/sidebar search
- [x] Gates at v3.10.0: tsc ✓ · eslint ✓ · vitest 59 files / 718 tests ✓ (6 new gate tests) · verify:docs ✓ · build ✓

## Milestone C — immediate handoff tranche (unversioned)
- [x] **Interactive `ask_user`:** inline option/custom-answer card, explicit Skip, awaited tool result, and abort-safe cleanup in the chat store.
- [x] **Persistent rules:** `/.unq/rules.md` is the canonical Project Knowledge file, with legacy metadata fallback, bounded sectioned/deduplicated `update_rules`, locks, timeline diff records and checkpoints.
- [x] **Project Brain context:** BM25 ranks relevant files for each request, prompt includes a compact exports/importers hint, and `.env*`/rules content are excluded from ranked/full-file context even if pinned or mentioned.
- [x] Verification for this tranche: `tsc --noEmit`, `eslint src`, Vitest 61 files / 729 tests, `verify:docs`, production build. No live-provider or Chromium E2E run.
- [ ] Broader roadmap scope (per-hunk UI, `.env` editor, remaining permission cards, automatic visual judgement, etc.) remains unreserved and is not part of this handoff tranche.

## v3.9.0 — Resizable panels, provider organization, bare composer
- [x] Every split is obviously draggable: `SplitPane` handle is now a 13px grip chip (three-dot pill, hairline, accent glow while dragging, `aria-valuenow`, double-click reset) instead of an invisible 1px line; keyboard arrows preserved
- [x] App sidebar drag-resizes (200–420px, persisted `unq.sidebarW`, double-click reset) and the Theme panel in `RightPanel` drag-resizes (220–480px, persisted `unq.themeW`) — same grip-chip language everywhere
- [x] Model picker organization: provider headers get icon tiles, model counts, key-status sublines and an Active badge; flat lists (Recommended, search, favorites, recents) label every row with its provider; search results are grouped by provider under a summary; models under a provider are indented
- [x] Providers Hub rows show icon tile + "N models · capability · key status · using <model>" subline (cryptic compat badges removed)
- [x] Composer: inner textarea box removed (bare, shadow/ring-free) — single glass surface with a focus-within accent ring
- [x] Gates at v3.9.0: tsc ✓ · eslint ✓ · vitest 59 files / 712 tests ✓ · verify:docs ✓ · build ✓ (see CHANGELOG for chunk sizes)

## v3.8.0 — Premium UI/UX overhaul
- [x] Signature indigo→violet gradient + glow tokens (`--grad-accent`, `--glow-accent`, `.grad-accent/.grad-soft/.text-grad/.card-lift/.animate-rise`) layered over the untouched OKLCH ladder (`src/index.css` v3.8 section) · ambient body mesh + stronger glass (22px blur)
- [x] Primitives upgraded: gradient/glow primary actions, pill badges + segmented control, keycap `Kbd`, gradient-ring `EmptyState`, accent-bar `Section`, premium `Switch`, focus rings, 24px glass `Modal`/`Drawer`, tinted-icon toasts
- [x] Organized chrome: sidebar (wordmark + v3.8 chip, active-view pill, gradient project avatars with relative time, account card), glass workspace/chat/preview top bars, gradient Publish/send/FABs, gradient mobile nav indicator
- [x] Home launchpad: eyebrow pill, gradient headline word, staggered rise motion, trust row, count-pill section headers; premium project/template cards with hover lift
- [x] Gates at v3.8.0: tsc ✓ · eslint ✓ · vitest 59 files / 712 tests ✓ · verify:docs ✓ · build ✓ (see CHANGELOG for chunk sizes)

## v3.7.0 — Milestone B
- [x] Gates at v3.7.0: verify:docs ✓ · tsc ✓ · eslint ✓ · vitest 59 files / 712 tests ✓ · vite build ✓ (index 626.49 kB, typecheckWorker 7,354.62 kB) · Chromium e2e 206/206 ✓
- [x] RecoveryCard + live status unit tests and Chromium checks (P0 #0 → VERIFIED) · [x] native tools on the wire (4 protocols + XML fallback, unit-tested) · [x] `toolExecutors.ts` (12 tools, unit-tested) · [x] `runToolLoop` + `store/autoVerify.ts` verify loop · [x] lazy `typecheckWorker` chunk proven in `dist/` · [x] CodeMirror squiggles + Diagnostics bar (#16 VERIFIED in Chromium) · [x] `✓ Verified` receipt badge (unit + Chromium) · [x] smart model routing (unit-tested)
- [ ] Auto-verify loop observed against a live LLM (no API key in CI) · [x] `ask_user` card + `update_rules` / Project Knowledge UI (immediate Milestone C handoff tranche; unversioned) · [ ] automatic vision judgement for the Visual receipt row
| Unversioned · Anti-slop studio craft pass via `impeccable` + `frontend-design` (branch `gemini`) | ✓ `verify:docs` · `tsc` · `eslint` · Vitest 62/62 (752 tests) · `vite build` |
