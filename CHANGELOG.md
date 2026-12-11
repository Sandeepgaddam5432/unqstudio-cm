# Changelog

## v3.10.0 — Security hardening: publish leak gate, Supabase key guard, proxy Origin requirement
- **Publish leak gate (P0 fixed):** the secret scanner (`src/core/security/leakScanner.ts`) is finally wired into every exit path. `snapshotToDeployFiles` (GitHub/GitLab push) now excludes `.env*` files (except `.env.example`) and throws on blocking secrets found in source; `staticSiteFiles` (Netlify/Vercel/Cloudflare deploy) scans the source snapshot **and** the compiled html, catching secrets inlined via `VITE_*` vars at build time; `exportZip` (Download ZIP, project-card export, Project Settings) excludes `.env*` and blocks on hard secrets. Findings render as `file:line [kind] masked-preview — remediation` in the existing publish log/toast. Warn-level (high-entropy) findings never block.
- **Supabase scaffold guard (P0 fixed):** `fullstackScaffold` calls `clientSnippetSafe` before writing `/.env` (previously imported but never called), and `clientSnippetSafe` now also rejects `sb_secret_` keys in addition to `service_role` JWTs — a service/secret key can no longer be embedded into a browser project by the one-click scaffold.
- **CORS proxy (P0 reduced):** `/api/proxy` rejects requests without an `Origin` header (403). The app always sends one; scripts and scanners without it are turned away. Residual abuse resistance (edge rate limiting) is a deployment-side control and stays flagged `needs_validation`.
- **Craft-floor polish (impeccable audit):** text caret themed with `caret-color: var(--c-accent)`; placeholder text raised from `--fg-quaternary` (~2–3:1) to `--fg-tertiary` (≥4.5:1 in both themes) across Field, Command Palette, Model Picker, inline edit, and sidebar search.
- Gates: tsc ✓ · eslint ✓ · vitest 59 files / 718 tests ✓ (6 new gate tests: leakScanner gate, deploy gate, zip gate, Supabase guard, proxy Origin) · verify:docs ✓ · build ✓.
- **Unversioned Milestone C continuation (immediate handoff scope only):** added an abort-safe `ask_user` card and awaited answer flow; made `/.unq/rules.md` the bounded Project Knowledge source with sectioned/idempotent `update_rules`, VFS locking, timeline diffs and checkpoints; wired Project Brain BM25 ranking + export/importer hints into request context. `.env*` and rules file contents do not enter ranked/full-file context, even when pinned or mentioned. No release version reserved.
- Continuation gates: tsc ✓ · eslint ✓ · Vitest 61 files / 729 tests ✓ · `verify:docs` ✓ · production build ✓ (catalog fetch skipped; committed snapshot used). No Chromium E2E or live-LLM run.
- **Whole-app UI craft pass (approved 2026-12-07, presentation-only):** shared primitives now use solid semantic accents and quieter surfaces; removed ambient/glow/lift/entrance effects from the foundation while retaining theme preferences, reduced-motion support, accessible dialogs, and existing sheet/menu behavior. Home now presents one project-start composer; Templates & Showcase, New Project templates, and GitHub/ZIP import paths remain available; Projects/Chats empty states are compact. Chat keeps its three-zone layout and all composer/model/recovery/clarification actions; Send is a single solid accent action and Queue/Stop remain separate. Workspace/Preview/Code now group frequent browser actions in solid chrome, keep less-used utilities in existing menus, expose distinct preview states, and retain mobile pane navigation plus Code, diagnostics, search, diff, token, and history tools. Task 4 focused regressions passed (3 files / 32 tests); repository gates passed at 61 files / 742 tests, `verify:docs`, typecheck, lint, and production build (catalog sync skipped; committed snapshot retained). Route/swipe/bridge/VFS/action/store contracts remain intact. Settings, account, connectors, onboarding, vault, and Project Settings now use solid neutral panels, semantic actions, touch-reachable controls, and accessible connection/auth feedback while preserving official brand colors, all actions and sections, Project Rules behavior, and existing auth/provider/vault/store/persistence contracts. Task 5 focused regressions passed (2 files / 22 tests), and repository gates passed: `verify:docs`, typecheck, lint, full suite (61 files / 743 tests), and production build (catalog sync skipped; committed snapshot retained). Task 6 Publish/Share and Command Palette polish is complete: all Publish tabs and existing deploy/export/SEO/QR/database actions remain; Command Palette search, keyboard navigation and commands remain. Its focused regressions passed (5 files / 34 tests), and the code map is regenerated with `verify:docs` passing. Task 7 added a whole-app cross-surface E2E section covering Home/import, empty and populated lists, no-model setup + Retry, workspace/Preview/Code, settings/connectors/Publish, keyboard/focus, reduced motion, themes, and six viewport sizes. Final runnable gates passed: `verify:docs`, typecheck, lint, Vitest 62 files / 746 tests, and production build (catalog sync skipped; committed snapshot retained). `npx playwright install --list` found no browser executable, so E2E/browser QA was skipped as environment-limited and is not claimed.

- **Unversioned accessibility + landing/list continuation (2026-12-07; no release version reserved):** added hash-router-safe skip navigation to one main landmark, higher-contrast shared focus rings, and reusable roving arrow/Home/End navigation with roving tab stops across shared tabs/segmented controls, Settings, ModelPicker, provider/connector filters, Appearance, and custom-provider radio choices. Form labels now associate with controls; project/chat entries expose separate named open and action buttons; Home/Projects/Chats hierarchy and spacing were refined on desktop and mobile. Final gates: typecheck, lint, `verify:docs`, Vitest 62 files / 752 tests, and production build (catalog sync skipped; committed snapshot retained). Chromium/browser QA was skipped because no browser executable is installed; no visual QA is claimed.
- **Unversioned anti-slop studio craft pass (2026-12-10; branch `gemini`, no release version reserved):** applied the repo's `impeccable` craft floor and `frontend-design` principles across 16 UI files to eliminate AI-generated defaults (eyebrow kickers, gradient headline words, 3-icon badge strips, staggered slide-ins, nested double-border hero composer, ghost border+shadow cards, decorative chrome blur, left-edge tab bars) while preserving UnQStudio's native Obsidian Dark / Paper Light + Geist + solid Indigo-Violet identity, architectural display scale, quiet aurora horizon, and `shadow-xl-surface` floating dialogs. Verified on Node v22.24.0: `verify:docs`, `tsc --noEmit`, `eslint src`, Vitest 62 files / 752 tests, and `vite build`.

- **Unversioned Sprint 1 — Next-Level Blueprint, 5 Studio Panels & 19 Autonomous AI Tools (2026-12-10; branch `gemini`, no release version reserved):** committed `DOCS/11-NEXT-LEVEL-BLUEPRINT.md`; wired `PackageManager` (`npmSearch.ts`), per-hunk Accept/Reject `DiffViewer` (`hunkDiff.ts`), `A11yAudit` drawer (`a11yChecks.ts`), offline-ready `SchemaDesigner` (`erd.ts`), and `EnvEditor` (`leakScanner.ts`); expanded `TOOL_SPECS` & `toolExecutors.ts` from 12 to 19 tools (`search_npm`, `install_package`, `remove_package`, `scan_secrets`, `audit_a11y`, `create_checkpoint`, `generate_migration`). Verified on Node v22.24.0: `verify:docs`, `tsc --noEmit`, `eslint src`, Vitest 63 files / 767 tests, and `vite build`.

## v3.9.0 — Resizable panels, provider organization, bare composer
- **Draggable panels everywhere**: `SplitPane` handle upgraded from an invisible 1px line to a 13px grip chip (three-dot pill + hairline, accent glow while dragging, `aria-valuenow/min/max`, double-click reset, keyboard arrows kept). App sidebar now drag-resizes 200–420px (persisted `unq.sidebarW`); the Theme panel drag-resizes 220–480px (persisted `unq.themeW`). Same grip language on every divider.
- **Provider/model organization**: picker provider headers are now icon tiles with model counts, key-status sublines ("12 models · key saved") and an Active badge; every flat-list row (Recommended, search, favorites, recents) shows its provider name; search results group by provider under the capped-results summary; models nested under a provider are indented. Providers Hub rows carry the same clarity ("N models · Works right in the browser · key saved · using <model>") and the cryptic compat badges are gone. Model pill tooltip names provider + model.
- **Composer**: the inner textarea box (inset shadow + focus ring inside the glass shell) is removed — one bare surface, with a focus-within accent ring on the composer itself.
- Gates: tsc ✓ · eslint ✓ · vitest 59 files / 712 tests ✓ · verify:docs ✓ · build ✓ (index chunk ≈207 kB gzip, unchanged class).

## v3.8.0 — Premium UI/UX overhaul: signature gradient system, organized chrome, upgraded primitives
- **Design foundation** (`src/index.css`): new v3.8 layer over the untouched e2e-pinned OKLCH ladder — `--grad-accent` (indigo→violet), `--grad-accent-soft`, `--glow-accent`, utilities `.grad-accent/.grad-soft/.text-grad/.shadow-glow-accent/.card-lift`, staggered `.animate-rise` motion, ambient body mesh, stronger glass (22px blur/saturate), larger `.t-headline`, softer accent focus rings. Respects `prefers-reduced-motion`.
- **Primitives**: `Button` accent = gradient + glow + lift (primary keeps inverse style, both semibold with focus rings); `Input/Textarea` = rounded-xl inset fields with focus ring; `Label` = uppercase micro-labels; `Switch` = gradient pill with spring knob; `Badge` pills; keycap `Kbd`; `EmptyState` gradient-ring icon; `Section` accent-bar headers; `Tabs` gradient underline + pill `Segmented`; `Modal`/`Drawer` 24px glass with gradient headers; toasts with tinted icon chips.
- **Organized chrome**: `AppSidebar` wordmark + `AI Studio` subtitle + v3.8 chip, active-view pill (hash-synced), deterministic gradient project avatars with relative time, account footer card; desktop workspace/chat/preview bars = translucent glass; Publish, composer send, mobile publish pill, Projects/Chats FABs and the mobile nav indicator all use the signature gradient.
- **Home & cards**: eyebrow pill, gradient headline word, staggered hero rise, trust row (private/live/publish), count-pill section headers with subtitles; `ProjectCard`/`TemplateCard` hover lift + floating shadow; command palette glass panel with gradient selection; sidebar editor tabs/file-tree accent states.
- **Gates (real numbers)**: `tsc --noEmit` ✓ · `eslint src` ✓ · vitest **59 files / 712 tests ✓** · `verify:docs` ✓ · `vite build` ✓. No behaviour, store, core, or persistence changes — presentation layer only. ADR-3.8.0-1 in DOCS/06.

## v3.7.0 — Milestone B: native tools, bundled TS worker + squiggles, auto-verify, ✓ Verified receipt, smart routing
- **Native tool calling on all 4 wires** (`stream.ts`, `types.ts`, `tools.ts`): `tools`/`rawMessages`, `StreamChunk{tool-call, tool-fallback}`, accumulation for OpenAI/Anthropic/Gemini/Ollama, automatic XML fallback on `isToolUnsupportedError`.
- **`core/ai/toolExecutors.ts`**: 12 real executors (lock-aware mutations, `find_symbols` via repoMap + projectBrain, `verify_project`, `inspect_preview` with optional vision screenshot) and `executeToolCalls` (parallel read-only, sequential mutations). `runToolLoop` in `agentLoop.ts`.
- **`store/autoVerify.ts` + `store/chat.ts`**: after a Build turn the real preview build + TypeScript worker + bridge console/network/DOM audit feed `runVerifyLoop`; failures go to the native-tool fixer; honest `ChatMessage.receipt` persisted in IndexedDB; one checkpoint for fixes, whole-turn Undo unchanged.
- **CodeMirror inline TypeScript diagnostics** (`ui/code/tsDiagnostics.ts`, `CodeEditor.tsx`): wavy underline, gutter dot, hover `TS<code>: message`, Diagnostics bar + **Fix with AI**; 600 ms debounce with stale cancellation.
- **`✓ Verified` receipt badge** (`ui/chat/VerifyReceiptBadge.tsx`) in `MessageView`; `requestScreenshot` in `ui/preview/bridge.ts`; `flags.visualVerify`; `observePreview({settleMs})`.
- **Smart routing**: `fastProvider/fastModel`, `utilityConfig()`, Settings → Chat & Editor selector (`SelectSheet`); used by the prompt enhancer and inline ⌘K (model chip).
- **Tests**: `recovery.test.tsx`, `toolExecutors.test.ts`, `toolsWire.test.ts`, `verifyReceipt.test.tsx`, `tsDiagnostics.test.ts`, `utilityConfig.test.ts`; 24 new Chromium checks (build chunks, real TS worker TS2322 squiggle, bridge network/audit/screenshot, receipt + RecoveryCard zero-overflow @1440/@390).
- **Docs**: streaming reliability (P0 #0) and #16 promoted to VERIFIED; #1 #2 #4 #9 advanced but honestly still PARTIAL (no live-LLM run; `ask_user`/`update_rules` UI is Milestone C).

## v3.6.1 — 100x master roadmap (documentation only)
- Added `DOCS/10-100X-MASTER-ROADMAP.md`: dual-track architecture, P0 streaming unblocker, Top-5 order, all 41 capabilities upgraded to frontier specs, agent-needs self-critique, phased order. Statuses audited at `05ea311`: **5 VERIFIED · 22 PARTIAL · 10 MISSING · 4 TRACK-B**.
- Wired into `AGENTS.md`, `CLAUDE.md`, `README.md`, `DOCS/08` and the `verify:docs` required-file list.
- Corrected stale lines: README unit-test count (was 353; now dated 53 files / 655 tests), HANDOFF `Next:`, DOCS/08 stale baseline pointer.
- Audit findings recorded: the production build emits **no** `typecheckWorker` chunk; `isDestructiveSql` is not implemented; v3.5/v3.6 modules (`tools`, `verifyLoop`, `projectBrain`, `leakScanner`, `hunkDiff`, `npmSearch`, `a11yChecks`, `erd`, `typecheck*`) have no production importers.

## v3.6.0 — trust/safety, brain and full-stack core logic
- **Core logic (unit-tested, UI not yet wired — PARTIAL):** secret-leak scanner, per-hunk diff, Project Brain BM25 + `export *` resolution + usedBy graph, npm search/installer core, WCAG contrast math, Supabase ERD → SQL/RLS/Realtime/seed generator + destructive-SQL detector.

## v3.5.0 — agent tools, real TypeScript checker, preview telemetry 2.0
- **Tool layer** (`src/core/ai/tools.ts`): 12 typed agent tools; native function-calling serialisation for openai/anthropic/gemini/ollama, native stream accumulation (parallel calls), XML fallback, parallel read-only batching, arg validation. *Not yet on the wire (PARTIAL).*
- **Real TypeScript checker** (`src/core/runtime/tsCheck.ts`, lazy `typecheckWorker.ts`, `typecheck.ts`): `typescript` is now a runtime dependency used only in the worker chunk. *Not yet called from UI/agent (PARTIAL).*
- **Preview Telemetry 2.0:** fetch/XHR interception (`network`), DOM & layout audit (`audit:run`/`audit:result`), Network tab in the Console drawer, `observePreview` (≤ 10 s window, instant first-error trigger).
- **Honest receipts + verify loop** (`src/core/ai/verifyLoop.ts`). *UI badge not wired (MISSING).*

## v3.4.0 — resilient streaming & resumable writes
- **Resilient streaming** (`src/core/ai/resilientStream.ts`): 28 s chunk-gap watchdog (separate 120 s first-token budget), automatic mid-file continuation (≤ 2, exponential back-off) with last-25-lines tail context and overlap-deduplicated stitching, tighter retry for files that failed before meaningful output, lock-aware recovery, abort-safe.
- **Partial salvage:** cut-off files become `interrupted` ops with the partial preserved; completed files are never discarded; `RecoveryCard` offers **Resume** and **Retry failed file only**; live status line (`Writing /src/App.tsx · 148 lines…`, `Stream stalled at line 148 — resuming automatically (1/2)…`).
- **Prompts:** strict patch-first for files > 40 lines + chunk-budget discipline.
- `ArtifactStreamParser.flushInterrupted()` — a dangling `<create_fi` fragment is never leaked into chat text.

## v3.3.1 — ground-truth audit + strict doc-sync law
- **Audit:** every status doc re-verified against code (see `DOCS/08` "Ground-truth audit v3.3.1"); stale v2.1 / v3.2 / V3.2-M5 headers fixed; overstated claims tagged `PARTIAL`/`MISSING`.
- **verify:docs v2:** version/header consistency across `package.json`, README, PROGRESS, HANDOFF, CHANGELOG + strict git-diff doc-sync (`--strict-diff[=ref]`): any `src/ functions/ scripts/` change without DOCS/06 + CHANGELOG + PROGRESS + HANDOFF (+ DOCS/02 for added/removed files) fails.
- **e2e baseline fixed:** desktop "Project settings" click (a Settings dialog opened by Enter on the picker's first row was blocking the toolbar) and the OKLCH ladder check #7 (stale accent expectation → `oklch(52% .19 277)`). `E2E_ONLY=<substring>` runs a single section.
- **AGENTS.md / CLAUDE.md:** Zero-Exception Micro-Change Rule + Anti-Hallucination Rule.

## v3.2.0 (in progress)
- **V3.2-M5** Full-colour Connectors Hub (14 brands), custom connectors, Supabase full-stack engine.
- **V3.2-M4** Zero tool-call/diff leaks, tool cards, 2-row composer, / skills picker, working mic.
- **V3.2-M3** Mobile swipe shell with synced pill; real iframe template previews.
- **V3.2-M2** Calm grouped model picker, official full-colour brand icons, full-sheet swipe-to-dismiss.
- **V3.2-M1** Glass design system, indigo accent, custom SelectSheet + Color Studio, haptics opt-in.

## v3.1.0
- Full release: OKLCH depth system, Aurora backgrounds, native mobile nav, swipe workspace, Timeline | + Changes, Account/Connectors/Workspace settings. 147-check E2E.

- **M5** Account menu, preferences (queue/sound), personalization, permissions, connectors hub, workspace settings.

- **M4** Timeline | + Changes inspector, Used X tools row, Details/Preview version cards.

- **M3** Swipe scroll-snap workspace, mobile preview bar, inset desktop canvas, bubble polish.

- **M2** Native mobile nav pill, optical-centre launchpad, Projects & Chats views, skeleton loaders.

## v3.1.0 (in progress)
- **M1** OKLCH depth ladder, Geist typography, multi-ring shadows, SVG Aurora hero and Dashboard Background presets.

## v2.1.0 — Universal AI Studio
- **M1** Zero-leak branding (Model Catalog / Provider Directory / All Providers) + 4-source unified catalog (live /models → Provider Directory → OpenRouter → LiteLLM, fill-only, fail-safe); `sync:catalog`, edge `/api/catalog` (+ `/api/models-dev` alias).
- **M2** Zero-broken-icon system: 35 bundled glyphs → preloaded CDN glyph → deterministic monogram; model-family detection.
- **M3** `+ Add Custom Provider`: OpenAI / Anthropic / Gemini-native / Ollama-native adapters, custom headers, vault-held secrets, Test & Auto-Fetch Models, full CRUD.
- **M4** Windowed Model Picker (favorites, recents, capability search), categorised Settings hub, Providers Hub sections.
- **M5** Auto-Heal Builds, inline ⌘K selection edit in CodeMirror, Project Symbol Map context.
- **M6** `VITE_SITE_URL` SEO/AEO generator; hardened code map (persistence inventory, class methods, 100% real purposes); `DOCS/07`, `DOCS/08`; stricter `verify:docs`.
- **M7** 68-check headless-Chromium E2E against `dist/`, fresh `v21-*` screenshots, honest benchmark audit.


(Full timestamped history and ADRs: [DOCS/06-CHANGELOG-AND-ADRS.md](./DOCS/06-CHANGELOG-AND-ADRS.md).)

## 2.0.0
- **M1** Floating UI model picker (desktop popover / mobile bottom sheet), 3-zone chat grid, zero-overlap composer, chat customization, mobile bottom navigation.
- **M2** models.dev registry (snapshot + edge + live per-provider `/models`), compatibility tags, dynamic OpenAI-compatible routing for any registry provider.
- **M3** Official logo + derived brand assets, SEO/AEO (JSON-LD, llms.txt, robots, sitemap, manifest), About & FAQ footer.
- **M4** Optional Google (GIS + Drive AppData) and GitHub (Pages Function OAuth + Gist) sign-in and cloud sync.
- **M5** Living documentation system: `AGENTS.md`, `CLAUDE.md`, `DOCS/01–06`, generated code map, `verify:docs` guard.
- **M6** Playwright E2E for layout/overlap, scroll anchoring, registry, SEO and auth UI + fresh screenshots.

## 1.0.0
First production release.
- **Workspace**: adaptive Studio / Code modes, command palette, themes (Obsidian Dark, Paper Light), responsive down to 375 px.
- **VFS**: IndexedDB projects, file/folder locks, compressed checkpoints (restore / fork / diff), ZIP import/export, local-folder sync, JSON backup.
- **Runtime**: esbuild-wasm pluggable engine, esm.sh packages with persistent cache, Tailwind v4 browser runtime, sandboxed preview + bridge, error banner with Fix-with-AI, viewports, screenshots.
- **AI**: 20 BYOK providers, Build/Plan/Ask, streaming artifact + patch protocol, reasoning blocks, approval tray, enhancer, vision, voice, @mentions, token/cost meter, encrypted vault, MCP connector probe.
- **Editor**: CodeMirror 6, explorer, search/replace, split/unified diff, visual click-to-edit inspector, Theme Studio.
- **Templates**: 8 static templates verified by compile + strict type-check tests.
- **Publish**: GitHub (import/push/Pages), GitLab, Netlify, Vercel, Cloudflare Pages (+fallback), Supabase explorer.
- **Quality**: 100+ unit tests, strict TypeScript, ESLint, headless Chromium E2E.

## 3.0.0
- Native mobile app shell, BottomSheet, PWA meta, haptics, Lovable Warm accent.
- Home launchpad, collapsible sidebar/drawer, project thumbnails, template showcase (Preview/Remix).
- Build activity card, inline Version Cards, follow-up chips, Plan card, Model Picker keyboard navigation.
- Preview route bar, viewport pills, visual inspector (popover / mobile sheet) with Ask-AI box.
- Project Settings hub (Project Knowledge, Version History, Integrations); Publish sheet with SVG QR + SEO editor.
- Multi-step agent loop (read/search/verify, 1–5 steps) and symbol/dependency graph.
- E2E: 106 checks incl. mobile 390×844 and desktop 1440×900.

## [3.3.0]
### Added
- `functions/api/proxy.ts` streaming CORS proxy (SSRF-guarded) + `src/services/llm` client routing and URL normalisation; "Route via UnQStudio CORS Proxy" toggle for custom providers.
- `SwipePager` (transform track, spring physics), `NewProjectSheet`, `MobileHome`, `startProjectFromPrompt`.
### Changed
- Mobile Home is a single zero-scroll screen; templates live under Projects → New project. One floating CTA per tab. Model selector: no autofocus, one scroller, opaque header, de-duplicated catalog, 5 tabs. Assistant header: hammer badge replaced by a quiet brand dot.
### Fixed
- Home "Hi" no longer lands on an empty Preview with the message dropped; send without a key keeps the message and shows an actionable error.
- Header/FAB overlap while swiping; model picker could not be touch-scrolled; composer model pill overflowing onto Send.
