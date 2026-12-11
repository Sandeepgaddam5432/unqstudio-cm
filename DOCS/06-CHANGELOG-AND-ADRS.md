# 06 · Changelog & Architecture Decision Records

## Changelog

### v3.10.0 — Whole-app UI craft pass (presentation-only; 2026-12-07)
- Approved Native implementation keeps the product identity, themes, Geist typography, routes, stores, persistence keys, and all actions unchanged. Shared foundations now use solid semantic accent states, quieter solid non-overlay surfaces, reduced ambient/glow/lift/entrance effects, and restrained separation only for overlays.
- Shared Button, Switch, Tabs/Segmented, EmptyState/Section, fields, dialogs, popovers, toasts, select/color, and tooltip treatments were refined. Desktop Modal titles now label their dialogs accessibly; Escape and BottomSheet scroll restoration are covered by contract tests.
- Home/navigation hierarchy now presents one project-start composer, with templates kept in Showcase and Projects → New project and GitHub/ZIP imports retained. Projects and Chats have concise empty guidance beside their existing actions; the mobile route/pager contracts are unchanged. Task 2 focused coverage passed (4 files / 21 tests), followed by the full 61-file / 739-test suite, `verify:docs`, typecheck, lint, and production build. Chromium/browser QA remains unavailable.
- Chat retains the 3-zone header / conversation / composer contract and all existing affordances. The composer has one solid accent Send action, with Queue/Stop separate while busy; user turns, activity, recovery, verification, version, and follow-up treatments are quieter and easier to scan. Model setup + Retry, clarification, attachments, Skills, mentions, voice, enhancement, queue, undo, and accurate receipt states remain. Focused chat regressions passed (7 files / 52 tests); its repository gates passed at 61 files / 741 tests, typecheck, lint, `verify:docs`, and production build (catalog sync skipped; committed snapshot retained). Chromium/browser QA remains unavailable.
- Workspace / Preview / Code retain mobile Chat ⇄ Preview swipe and pane indicator, safe-area controls, routes, viewport selection, visual edit, console, popout/fullscreen, screenshot, zoom, rotation, custom viewport, appearance, search/replace, editor tabs, file tree, diagnostics, diffs, tokens, and History. Frequent browser actions remain on solid toolbar chrome; screenshot and lower-frequency settings stay in existing options menus. Preview now distinguishes no-preview, build progress, build error, and rendered states with accessible progress/error semantics; mobile Code views are labeled and selected state is exposed, while file and diff actions remain reachable at narrow widths. Focused regressions passed (3 files / 32 tests); full repository gates passed at 61 files / 742 tests, `verify:docs`, typecheck, lint, and production build (catalog sync skipped; committed snapshot retained). No Chromium QA is claimed.
- **ADR-3.10.0-3:** Visual emphasis comes from task hierarchy and real content, not ambient effects. Keep token values and user preferences intact; use solid `--c-accent` states, reserve blur for true overlays, and retain only brief state/action motion. Cost: a quieter surface has less decorative depth; the gain is clearer hierarchy and steadier theme behavior.
- **ADR-3.10.0-4:** Workspace controls are grouped by frequency, not removed: keep navigation/viewport/edit/console actions visible and put screenshot/zoom/rotation/custom viewport/appearance behind the existing Preview options menu; mobile-specific popout/fullscreen stay in that same menu. This keeps the toolbar legible at narrow widths while preserving all existing action paths and bridge/VFS/store contracts.
- **Task 5 — Settings / account / connectors / Project Settings:** refined bordered surfaces, solid semantic actions, connector cards, account/cloud-sync panels, provider/vault controls, onboarding, and responsive Project Settings controls. Official connector brand glyphs and all sections/actions remain; auth, permissions, provider and connector behavior, BYOK/local-first storage, settings/sheet IDs, persisted keys, and Project Rules save/checkpoint behavior are unchanged. Focused regressions pass (connectors + primitives: 2 files / 22 tests); Task 5 repository gates passed: `verify:docs`, `tsc --noEmit`, lint, full Vitest (61 files / 743 tests), and production build (catalog sync skipped; committed snapshot retained). Chromium/E2E remains environment-limited; no browser QA is claimed.
- **ADR-3.10.0-5:** Keep system hierarchy and brand identity distinct: use solid neutral surfaces and semantic accent for settings actions/selections, while preserving official full-colour connector marks. The cost is less decorative depth; the benefit is consistent, scannable controls without changing connection or persistence contracts.
- **Task 6 — Publish / Share / Command Palette:** retained all five Publish tabs and SEO fields, QR, deploy, Git/Pages, ZIP, Supabase and full-stack actions while calming the SEO preview and publishing controls. The Command Palette keeps shortcuts, search, command providers and keyboard selection with a named dialog, labelled input, solid selection and visible focus. Focused regression: 5 files / 34 tests passed; code map regenerated and `verify:docs` passed. No publishing or command behavior changed.
- **ADR-3.10.0-6:** Share/deploy and command overlays must emphasize the current state and primary action without changing the action graph. Use a neutral SEO card and a solid selected command row; retain all tabs, validation, logs, metadata, keyboard behavior and provider-defined actions.
- **Task 7 — Cross-surface regression and final gates:** added `whole-app-polish` Playwright coverage for Home/import, empty/populated Projects and Chats, no-model setup + Retry, workspace/Preview/Code, Settings/Connectors/Publish, keyboard/focus, reduced motion, theme/accent, and six viewport sizes. Runnable gates passed: `verify:docs`, `tsc --noEmit`, lint, Vitest (62 files / 746 tests), and production build (catalog sync skipped; committed snapshot retained). `npx playwright install --list` found no browser executable and the earlier Chromium download failed with `ECONNRESET`; E2E/visual QA was skipped and remains `ENV-LIMITED`.
- Tasks 1–7 of the whole-app pass are complete; v3.10.0, routes, stores, persistence, auth/provider behavior, Project Rules behavior and publishing behavior remain unchanged. No browser QA is claimed.
- **Unversioned accessibility + landing/list continuation (2026-12-07; no release version reserved):** added hash-router-safe skip navigation to one main landmark, higher-contrast shared focus rings, and reusable roving arrow/Home/End navigation with roving tab stops across shared tabs/segmented controls, Settings, ModelPicker, provider/connector filters, Appearance and custom-provider radio choices. Form labels now associate with controls; project/chat entries expose separate named open and action buttons; Home/Projects/Chats hierarchy and spacing were refined on desktop and mobile. Regression tests pass; final gates: typecheck, lint, `verify:docs`, Vitest 62 files / 752 tests, and production build (catalog sync skipped; committed snapshot retained). Chromium/browser QA was skipped because no browser executable is installed; no visual QA is claimed.
- **ADR-UI-A11Y-1:** use one shared roving-focus helper for custom tabs and single-choice groups, and represent result filters as radio groups rather than tab panels when they do not own distinct panels. Keep the skip anchor from mutating the router's hash by focusing the main landmark directly; preserve route/store/action contracts.
- **Unversioned anti-slop studio craft pass (2026-12-10; branch `gemini`, no release version reserved):** applied `.agents/skills/impeccable/reference/craft-floor.md` and `frontend-design` directly across 16 UI files (`src/index.css`, `Home.tsx`, `MobileHome.tsx`, `AuroraBackdrop.tsx`, `ProjectCard.tsx`, `TemplateCard.tsx`, `AboutFaq.tsx`, `TopBar.tsx`, `AppSidebar.tsx`, `ChatPanel.tsx`, `Composer.tsx`, `MessageView.tsx`, `MessageBubble.tsx`, `PreviewToolbar.tsx`, `SettingsDrawer.tsx`, `PublishSheet.tsx`): removed ALL-CAPS eyebrow kickers, gradient single-word headline text, generic 3-icon hero trust strip, staggered `rise-1..4` bounce, nested double-border composer, ghost border+shadow cards, decorative header blur, and left-edge tab bars; refined architectural typography (`46px`/`-0.032em`), quiet horizon aurora, clean monogram empty cards, `68ch` FAQ measure, and browser-surface details (`tabular-nums`, link underline offset). Verified on Node v22.24.0: `verify:docs`, `tsc --noEmit`, `eslint src`, Vitest 62 files / 752 tests, and `vite build`.
- **Unversioned Sprint 1 — Blueprint + 5 Studio Panels + 19 AI Agent Tools (2026-12-10; branch `gemini`, no release version reserved):** committed the static-first architecture roadmap (`DOCS/11-NEXT-LEVEL-BLUEPRINT.md`), wired 5 browser-native engines into production UI (`PackageManager` in `CodeMode`, per-hunk Accept/Reject in `DiffViewer`, `A11yAudit` drawer in `Preview`/`PreviewToolbar`, offline-ready `SchemaDesigner` in `SupabaseTab`, and `EnvEditor` with live `leakScanner` alerts in `ProjectSettings`), and expanded `TOOL_SPECS` + `toolExecutors.ts` from 12 to 19 autonomous agent tools (`search_npm`, `install_package`, `remove_package`, `scan_secrets`, `audit_a11y`, `create_checkpoint`, `generate_migration`). Verified on Node v22.24.0: `verify:docs`, `tsc --noEmit`, `eslint src`, Vitest 63 files / 767 tests, and `vite build`.
- **ADR-SPRINT1-1:** Wire every dormant browser-native core engine (`npmSearch`, `hunkDiff`, `a11yChecks`, `erd`, `leakScanner`) simultaneously to both a clean human UI panel and an autonomous AI agent tool so humans and agents share identical deterministic, lock-aware primitives at $0 server cost.
- **ADR-UI-DEPTH-1:** elevate UnQStudio's own native design language rather than adopting an external brand theme — restore restrained tactile depth, frosted floating chrome, and gentle motion while keeping all routes, stores, persistence keys, tokens, and accessibility contracts unchanged.

### v3.10.0 — Security hardening: publish leak gate (behaviour change)
- **Leak gate at every exit boundary:** `assertNoLeaks`/`isEnvFile` (`leakScanner.ts`) enforced in `snapshotToDeployFiles` (git push), `staticSiteFiles` (static deploy; scans source + compiled html), and `exportZip` (ZIP export). `.env*` (except `.env.example`) never ships; blocking findings (provider keys, `service_role` JWTs, `VITE_*` secrets, private keys) abort with `file:line [kind] preview — remediation`. Warn-level entropy findings never block.
- **Supabase guard:** `fullstackScaffold` enforces `clientSnippetSafe` (now also rejects `sb_secret_`) before writing `/.env`.
- **Proxy:** no-`Origin` requests get 403 (was: allowed). Edge rate limiting remains `needs_validation` (deployment config, not in repo).
- **ADR-3.10.0-1:** Secrets are stopped at the last trusted decision point (the snapshot→artifact builders), not in each UI tab — one gate, three exits, identical semantics. Exclusion for env files (they are config, not code), hard-block for pattern hits (they are credentials).
- **ADR-3.10.0-2:** Origin-presence is a speed bump, not authentication — documented as such in `functions/api/proxy.ts`; the honest residual control is Cloudflare rate limiting on the deployed project.

### Milestone C — immediate handoff tranche (unversioned)
- **Interactive clarification:** `runToolLoop` awaits the injected `ask_user` callback; chat state exposes one pending request at a time, and the inline `ClarificationCard` supports option buttons, custom text and Skip. Abort/switch/stop removes the listener and resolves the pending promise so the loop cannot hang.
- **Persistent project rules:** `/.unq/rules.md` is the canonical file; existing `ProjectMeta.knowledge` remains a fallback for projects that do not yet have the file. Project Settings edits the same file, `update_rules` writes a bounded, sectioned, case-insensitively deduplicated rule through lock-aware `applyOp`, returns before/after diff data for the timeline, and both UI/tool writes checkpoint the resulting state.
- **Project Brain:** `buildMessages` passes the request text to `buildProjectContext`; BM25 rank scores determine context order and a compact brain section lists relevant paths, exports and importers. `.env*`, `/.unq/rules.md`, and standard skipped files are excluded from ranked/full-file context; pinning or mentioning an env file does not expose its contents.
- **ADR-C-1:** Clarification is a single in-memory pending promise, not persisted background-run state. Explicit Skip and Abort are the exits; this tranche does not claim automatic timeout or reload/resume.
- **ADR-C-2:** The VFS rules file wins over metadata when present; metadata is only a backward-compatibility fallback. The single 8,000-character cap applies at editor, append and prompt-injection boundaries.
- **ADR-C-3:** BM25 stays deterministic and local; ranked candidates are ordered before budget selection, while existing pins/mentions and entry files retain precedence. No worker or incremental content-hash index is introduced in this scope.
- **Verification:** `tsc --noEmit`, `eslint src`, Vitest 61 files / 729 tests, `verify:docs` and production build pass (prebuild catalog fetch skipped; committed snapshot used). Live-provider and Chromium E2E verification remain outstanding.

### v3.9.0 — Resizable panels + provider organization (presentation only)
- **Panels:** `SplitPane` grip chip (13px hit zone, three-dot pill, drag glow, ARIA value, double-click reset); sidebar width drag 200–420px (`unq.sidebarW`); theme panel width drag 220–480px (`unq.themeW`). All dividers share one grip language.
- **Providers:** picker headers = provider identity (icon tile, count, key status, Active badge, chevron); flat rows carry a provider label; search groups by provider; nested models indent. Providers Hub rows mirror the same subline pattern. Composer textarea is bare (no inner box) with a container focus ring.
- **ADR-3.9.0-1:** Discoverability beats minimalism for chrome — dividers are visible affordances (grip pill at 70% rest opacity), and identity (provider) is always text-visible next to a model, never tooltip-only.

### v3.8.0 — Premium UI/UX overhaul (presentation only)
- Signature gradient system (`--grad-accent` indigo→violet, `--glow-accent`) layered **over** the untouched OKLCH ladder — the ladder values are pinned by `scripts/e2e.mjs` check #7, so v3.8 adds utilities (`.grad-accent`, `.text-grad`, `.card-lift`, `.animate-rise`) instead of retuning tokens.
- Upgraded primitives (Button/Field/Switch/Badge/Kbd/EmptyState/Section/Tabs/Modal/Toast), organized sidebar (active-view pill, gradient avatars, account card), glass top bars (workspace/chat/preview), gradient Publish/send/FAB/nav accents, Home hero hierarchy + trust row, hover-lift cards.
- **ADR-3.8.0-1:** Premium identity comes from a *layer*, not a token rewrite — gradient/glow/motion utilities compose with existing tokens, so light/dark/warm themes and the e2e ladder check stay intact. One accent per view rule preserved (gradient counts as the accent).
- Gates: tsc ✓ · eslint ✓ · vitest 59 files / 712 tests ✓ · verify:docs ✓ · build ✓.

### v2.0 — V2-M6 · Playwright E2E + visual audit
- `scripts/e2e.mjs` rewritten: 78 checks at 1440×900, 768×1024 and 375×812 — dropdown anchoring (scroll, resize, trigger movement), mathematical zero-overlap + zero-horizontal-overflow audit of chat header/messages/composer/every toolbar button, bottom-sheet behaviour, registry + live `/models` fetch (mocked), SEO/AEO assets, auth UI, v1 regression (SaaS compile in sandboxed iframe, Ctrl+E, theme, palette), zero console errors.
- Bugs found and fixed by the audit: chat header overflow in narrow split panes (container query `@lg`), mobile top-bar title collision with the Studio/Code switch (hidden <768px; bottom nav replaces it).
- Fresh screenshots: `DOCS/screenshots/v2-home.png`, `v2-studio-desktop.png`, `v2-mobile-chat.png`, `v2-models-picker.png` (+ `v2-mobile-picker.png`).

### v2.0 — V2-M5 · Living documentation system
- `AGENTS.md`/`CLAUDE.md` constitution with the immutable Doc-Sync Law; DOCS/01–06 complete.
- `scripts/gen-codemap.mjs` now also embeds Zustand state shapes; `verify:docs` checks presence, undocumented/stale files and that the generated map is current.
- README/CHANGELOG refreshed; v1 ARCHITECTURE/DESIGN_SYSTEM marked superseded.

### v2.0 — V2-M4 · Optional Google/GitHub auth + free cloud sync
- Google GIS token client + Drive AppData sync; GitHub OAuth Pages Function + Gist sync; session-only tokens; GitHub token auto-injected into import/push/Pages deploy.
- AccountPill, AuthModal with honest unconfigured state and 3-step setup guide. 21 new unit tests.

### v2.0 — V2-M3 · Official logo, brand assets, SEO & AEO
- Official `logo.svg` integrated (TopBar, Home, Settings header, README); derived favicon/touch/PWA icons and 1200×630 OG card.
- index.html: full meta + 4 JSON-LD blocks; robots.txt, sitemap.xml, llms.txt, llms-full.txt, manifest.webmanifest.
- Home: semantic landmarks + collapsible About & FAQ footer. Tests in `seo.test.ts`.

### v2.0 — V2-M2 · models.dev universal registry + live model auto-fetch
- 3-tier discovery: build snapshot (`public/models-registry.json`, 327 providers / 9.4k models), edge function `/api/models-dev`, live per-provider `/models` fetch on key entry.
- Compatibility tagging (Browser-Ready 🟢 / Local 💻 / Requires Proxy 🔌) with filter tabs in picker and Providers settings.
- Any models.dev provider works immediately through the universal OpenAI-compatible adapter.
- `prebuild` runs `sync:models` (offline-safe). 19 new unit tests (`models.test.ts`).

### v2.0 — V2-M1 · Model dropdown anchoring, chat grid, UI polish
- `Dropdown` rebuilt on `@floating-ui/react` (autoUpdate/offset/flip/shift/size, portal) with mobile bottom sheet. Fixes the scroll-detach bug.
- Chat panel refactored to a strict 3-zone grid; composer toolbar wraps below the textarea; added `@file` button.
- Chat customization popover + persisted `useChatPrefs`.
- Mobile bottom navigation `Chat | Preview | Code`; workspace root `h-[100dvh]`.
- Added doc-sync infrastructure: `scripts/gen-codemap.mjs`, `scripts/verify-docs.mjs`, `AGENTS.md`, `CLAUDE.md`.

### v1.0 — M1…M8
Scaffold, VFS, esbuild-wasm runtime, multi-LLM orchestrator, Code Mode, 8 templates, deploy hub, Supabase explorer, E2E suite (see git history `feat(m1)`…`feat(m8)`).

## ADRs

### ADR-001 Floating UI instead of hand-rolled popover positioning
Hand-computed rects go stale on scroll; Floating UI's `autoUpdate` is the proven solution and also gives flip/shift/size. Accepted cost: ~10 KB gz.

### ADR-002 Generated code map + verify gate
Hand-maintained symbol docs rot. `scripts/gen-codemap.mjs` derives files, exports, imports, stores and persistence keys from source; `verify:docs` fails the commit when it drifts, making the docs self-enforcing for humans and agents.

### ADR-003 Wrapping toolbar instead of overlay composer
Absolute/overlay actions collide at narrow widths. A `flex-wrap` toolbar below the textarea cannot overlap by construction.

### ADR-004 Shared import-free normalizer instead of three copies
The Node script, the edge function and the browser all need the same models.dev → registry mapping. `modelsDev.ts` has zero imports so the `.mjs` script can transpile it with `esbuild-wasm` (already a dependency) and import it — no extra tooling (tsx/ts-node), no drift.

### ADR-005 Registry providers are opt-in, built-ins keep their ids
Showing 300+ providers in the picker is noise; registry providers default to disabled until a key/enable. Built-in ids (`gemini`, `together`…) are aliased to models.dev ids (`REGISTRY_ALIAS`) so previously saved keys are not orphaned.

### ADR-006 Honest `requires-proxy` instead of silent failure
Bedrock/Vertex/Azure need IAM/signed requests; calling them with a bearer key from a browser fails opaquely. They are tagged and blocked with an explanation rather than offered as selectable.

### ADR-007 Edge normalization is best-effort
Parsing the 7 MB upstream may exceed Free-plan CPU budgets on a cold edge. The client therefore treats the edge as one tier of three (edge → direct models.dev → bundled), validates the response shape, and caches 24h.

### ADR-008 SEO via static text + JSON-LD, not SSR
The app is a client-rendered SPA; prerendering would add a server/build step. Crawlers and answer engines get the same facts from `<noscript>`, JSON-LD, `llms*.txt` and the in-DOM About & FAQ, keeping the architecture fully static.

### ADR-009 Tokens in sessionStorage, not localStorage/vault
OAuth tokens are bearer credentials with broad scopes (`repo`, `gist`). Keeping them tab-scoped limits the blast radius of XSS persistence and keeps them out of backups; the cost is re-sign-in per session, which is one click.

### ADR-010 GitHub via edge function, Google via pure client
GitHub's web flow requires a client secret, so the code exchange must run server-side (Pages Function). Google's GIS token client needs no secret, so it stays 100 % static.

### ADR-011 Sync payload excludes the vault
Uploading even an encrypted vault to third-party storage creates an offline brute-force target. Sync carries projects/chats/settings only; API keys are re-entered per device.

## v2.1 — Universal AI Studio (in progress)

### V2.1-M1 — Zero-leak branding + 4-source unified Model Catalog
- User-facing UI, `index.html` FAQ/JSON-LD and `public/llms*.txt` no longer name the upstream directory: labels are **All Providers**, **Model Catalog**, **Provider Directory**, **Catalog synced**, **Refresh Catalog**. A Vitest suite scans every `src/ui` file and the SEO assets for the forbidden brand.
- Catalog = P1 live per-provider `/models` → P2 Provider Directory → P3 OpenRouter public API → P4 LiteLLM model specs (`src/core/ai/catalogEnricher.ts`). Enrichment is **fill-only**; each source fails independently; bundled `public/catalog-snapshot.json` is the floor.
- `scripts/sync-models-dev.mjs` → `scripts/sync-catalog.mjs` (`sync:models` kept as alias); `public/models-registry.json` → `public/catalog-snapshot.json`; edge `/api/catalog` (+ `/api/models-dev` alias).

**ADR-V21-1 — Four-source catalog, fill-only merge.** Context: a single registry lags same-day launches and misses pricing/limits. Decision: directory = identity/endpoints (wins), OpenRouter = new models + capabilities, LiteLLM = pricing/limits. Never override higher-priority fields; skip any failed source. Consequence: catalog is always ≥ snapshot, ~9k models, no hard dependency on any one upstream.

### V2.1-M2 — Guaranteed icons for every provider and model
- `src/ui/icons/*`: `ProviderIcon`, `ModelIcon`, `detectModelFamily` (38 pattern tests), 35 bundled glyphs, monogram fallback. Replaced the raw `<img src={logo}>` in `ProvidersTab`.

**ADR-V21-2 — Three-layer icons, preload-then-render.** Context: remote logos 404 / are blocked, leaving broken-image glyphs. Decision: bundle the top brands; for the rest preload the remote candidate and only mount it after it decodes; otherwise a deterministic monogram. Consequence: zero broken images by construction (verified in E2E: every `img` has `naturalWidth > 0`); +~42 KB (≈11 KB gzip) source for glyphs.

### V2.1-M3 — First-class custom providers, 4 wire protocols
- `stream.ts`: native Gemini (SSE) + Ollama (NDJSON) adapters, Anthropic base normalisation + browser-access toggle, custom headers merged everywhere; `modelFetcher.liveEndpoint` covers all four `/models` shapes; `listModels` now delegates to it.
- `CustomProviderModal` / `CustomProviderCards` + `useCustomProviders` store; vault-held key + headers; Test & Auto-Fetch with live preview.

**ADR-V21-3 — Protocol = ProviderKind; secrets only in the Vault.** Context: “custom” was OpenAI-only and headers were static. Decision: one discriminated `kind` selects request builder + parser + models endpoint; custom provider records hold no secrets; header values (often tokens) are encrypted like keys. Consequence: adding a 5th protocol is one builder + one parser + one `liveEndpoint` branch.

### V2.1-M4 — Picker & Settings reorganisation
- ModelPicker rewritten around a windowed flat row list (ADR-V21-4), favorites/recents, capability search, icons + chips, skeleton rows, Add Custom Provider footer. Settings → grouped nav; Providers Hub sections; new Account tab.

**ADR-V21-4 — Hand-rolled fixed-height windowing, no virtualization dependency.** Context: 327 providers × ~30 models froze the old grouped DOM list. Decision: flatten to rows of constant height and render `slice(first,last)` with absolute `translateY`; no new dependency (a 30-line window beats `react-virtual` for a constant row height). Consequence: O(visible) DOM; rows must stay 36px (variable height would need measurement).

### V2.1-M5 — Leapfrog IDE features
- Auto-Heal Builds (default on; Settings → Chat & Editor, quick toggle in Chat settings), inline ⌘K edit in CodeMirror, Project Symbol Map in `buildProjectContext`.

**ADR-V21-5 — Self-heal = bounded, observable, undoable.** Context: the old auto-fix fired a blind 5 s timer. Decision: wait for the actual compile result, retry ≤3 with exact errors + excerpts, stop on green / no progress / abort, and keep a single Undo that rolls back the whole series. Consequence: heal turns appear in chat (transparent) and cost tokens; users can disable or cap them.
**ADR-V21-6 — Symbol map instead of embeddings.** Context: no backend, no vector DB. Decision: regex export/import extraction (no parser dependency, ~1 ms for 100 files); full text only for pinned/mentioned/entry files. Consequence: approximate (re-exports via `export *` are not resolved) but deterministic, offline and ≥60% cheaper on mid-size projects.

### V2.1-M6 — SEO generator + documentation gaps
- `scripts/gen-seo-assets.mjs` (`prebuild`, `gen:seo`) driven by `VITE_SITE_URL`; code map now lists every IndexedDB database/store/index, all `sessionStorage` + `localStorage` keys, public class methods, never lists template-literal text as exports, and has a real purpose for 100% of files; `DOCS/07` written; `DOCS/04` bridge contract + colour tokens synced to the code; README/DOCS 05/DEPLOYMENT corrected; `verify:docs` fails on lazy purposes, missing DOCS 01–08, undocumented bridge events or missing `VITE_SITE_URL` docs.

**ADR-V21-7 — Detect-and-replace canonical origin.** Context: the canonical URL is hard-coded in 6 static files. Decision: keep committed, working files and rewrite the *detected* current origin at `prebuild` from `VITE_SITE_URL` (no template placeholders, so `vite dev` and raw `index.html` stay valid). Consequence: idempotent, reversible, zero code changes for a custom domain; the rewrite touches the working tree at build time only.

### V2.1-M7 — Verification
- `scripts/e2e.mjs`: 68 checks in headless Chromium against `dist/` — zero upstream-brand text, zero broken images, 4-protocol custom-provider flow with mocked live `/models`, favorites + windowed scroll, inline ⌘K, canonical/JSON-LD, theme, auth UI, chat zero-overlap at 1440 and 375, SaaS compile, zero console errors. Screenshots: `DOCS/screenshots/v21-*.png`. Honest audit in `DOCS/08`.

### V2.1-M7 visual-audit fix
- Screenshot review found the picker's metadata chips starving the model name in the 340 px panel and the list scrolling sideways. Fix: horizontal overflow hidden, capability chips are compact icon chips with titles, name has a 5 rem floor, desktop panel widened to 440 px.

## v3.0 — Lovable-class studio & native mobile UX (in progress)

### V3.0-M1 — Native mobile shell, draggable BottomSheet, PWA & visual elevation
- `BottomSheet` (spring physics in `sheetPhysics.ts`) now backs every `Modal`, `Drawer` and `Dropdown mobileSheet` below 768px (Model Picker, Publish, Settings, Project switcher).
- PWA shell: `viewport-fit=cover`, `apple-mobile-web-app-capable`, manifest `id`/`shortcuts`, theme-color synced to the active theme, safe-area CSS variables, no overscroll, 44px touch targets.
- `useVisualViewport` publishes `--kb-inset`; the workspace pads by it so the composer sits above the keyboard.
- `haptics.ts` + Appearance toggle; accent preset **Lovable Warm** (`data-accent="warm"`).
- Phone top bar = menu · Project Pill · Publish; floating `Chat | Preview | Code` bar with sliding indicator and build/error dot.

### ADR-012 One BottomSheet primitive instead of per-feature drawers
Modal/Drawer/Dropdown switch to the same sheet on phones so drag, scroll-lock and safe-area handling live in one tested place. Cost: Modal consumers get sheet chrome on <768px (title bar replaces the dialog header).

### V3.0-M2 — Lovable Home Launchpad, collapsible sidebar, live thumbnails
- `AppSidebar`: desktop rail (collapsed state persisted in `unq.app.v1`) and phone slide-over drawer with edge-swipe open / swipe-left or tap-outside close.
- Home: 'What should we build today?' hero with ambient mesh, floating composer (Build/Plan/Ask toggle, model pill, attach, mic, enhance), 1-tap starter chips, thumbnail project grid (star, Open/Rename/Remix/Project settings/Export ZIP/Delete) and Templates & Showcase (8 category pills, Preview, Remix).
- `ProjectMeta` gained `thumbnail`, `starred`, `knowledge`, `bookmarks` (IndexedDB schema unchanged: object store records are schemaless).
- Preview captures a thumbnail 1.5s after each successful build (≥15s apart) via the bridge `thumb:capture` layout snapshot, persisted by `persistThumbnail`.

### ADR-013 Thumbnails from a layout snapshot, not a pixel screenshot
The preview iframe is an opaque-origin sandbox, so canvas capture of its DOM is unreliable (tainting, `foreignObject` quirks, headless). The bridge instead walks computed styles (≤140 boxes) and the host renders an SVG (then WebP when the browser can). This works in every context, is escaped/sanitised, and is capped at 40k chars.

### V3.0-M3 — Signature Lovable chat UX
- `BuildActivityCard` (shimmer + live timer + steps), inline `VersionCard` (v1…, bookmark, Preview / Code·Diff / Restore with a safety checkpoint), `FollowUpChips` (deterministic, offline), Plan card with **Implement the plan** (flips to Build mode and sends).
- Model Picker keyboard navigation closes the DOCS/08 P1 a11y gap: combobox + `aria-activedescendant`, ArrowUp/Down (wrapping), Home/End, Enter, Escape and scroll-into-view in the virtual window.
- `useApp.requestTab('preview')` lets chat cards switch the phone view strip.

### ADR-014 Follow-up chips are rules, not a second LLM call
Chips must be instant, free and work offline on phones; a rule table over the project text is deterministic and unit-testable. Trade-off: less tailored than a model-written suggestion.

### V3.0-M4 — Preview canvas, route bar, mobile visual click-to-edit
- `PreviewToolbar`: back/forward/reload, editable route bar (hash or history routes via bridge `route:navigate|back|forward`; the bridge reports `route`), viewport pills with device frames, Visual edit pill, console badge, new tab and fullscreen (CSS fixed overlay, Esc exits).
- Inspector overlay is now signature blue `#3B82F6` with a tag + size badge. `VisualInspector` = Floating-UI popover (desktop) / modeless BottomSheet (phones); form adds font weight and an inline **Ask AI to edit this element** box that enqueues the DOM node, classes and source hint into chat.

### ADR-015 Route navigation by hash fallback
The preview is an opaque-origin `srcdoc` iframe where `history.pushState` to a path throws; the bridge therefore uses `pushState` only on http(s) documents (pop-out, tests) and `location.hash` inside srcdoc. Apps using hash routing (the templates) navigate; BrowserRouter apps are best-effort.

### V3.0-M5 — Project Settings hub, Project Knowledge, Publish sheet with QR
- `ProjectSettings` (Top-bar settings button, Project Pill sheet, Home card menu): Overview, **Project Knowledge** (`ProjectMeta.knowledge`, ≤ 8,000 chars, injected by `buildProjectContext` on every turn), Version History (bookmarks, compare, fork, restore with safety checkpoint), Integrations.
- `PublishSheet` replaces `PublishModal`: live URL (persisted in kv `liveUrl:<projectId>`), `src/lib/qrcode.ts` inline SVG QR, deploy targets, Share & SEO editor that rewrites `/index.html` through `core/deploy/seo.ts` (checkpointed).
- `jsqr` added (test-only use) to verify QR output with an independent decoder.

### ADR-016 Own QR encoder instead of a dependency
A QR encoder is ~200 lines, keeps the main chunk free of a library, and the correctness risk is covered by decoding real output with jsQR in CI. Limit: versions 1–10 (≤ 154 bytes at ECC M), enough for deploy URLs; longer input throws `RangeError` and the UI hides the QR.

### V3.0-M6 — Multi-step agent loop & upgraded symbol graph (closes DOCS/08 P0 #1, P1 #4 partially)
- `core/ai/agentLoop.ts`: after a Build turn applies edits, the loop verifies the real esbuild-wasm compile (`startWithVerify`), then runs up to `agentMaxSteps` (1–5, default 3, Settings → Chat & Editor) model turns. The model can emit `<read_file>`, `<list_files>`, `<search_project>`, `<verify_build>`; results return as OBSERVATIONS. File edits keep using the streaming XML artifact tags (locks enforced by `applyOp`). Steps stream into `BuildActivityCard`; the status pill's Stop and whole-turn Undo apply.
- `repoMap.ts` now reports component prop interface names (function, arrow, memo/forwardRef, `FC<Props>`), custom hooks vs zustand store slices, type aliases, re-exports and resolved local import edges (`Local import edges` block in the symbol map).

### ADR-017 Agent loop wraps `send()` instead of replacing the streaming orchestrator
The streaming parser, approval tray, usage metering and checkpoints all live in `runTurn`/`send`. The loop treats each `send` as one model step (edits are applied there), adds client-side read/search tools and build verification around it, and is testable in isolation through injected deps. Trade-off: tool tags are plain text rather than provider-native function calling (works on every provider/protocol).

### V3.0-M7 — E2E, screenshots, release
- `scripts/e2e.mjs` grows to 106 checks: native mobile (390×844: PWA meta/manifest, zero overflow on Home/drawer/Chat/Preview/Code/Project sheet/Publish sheet, drawer open+close, BottomSheet drag-dismiss, clean top bar, floating switcher, Visual Inspector sheet) and Lovable desktop (Home, collapsing sidebar, template filter + Preview + Remix, live esbuild-wasm compile, picker keyboard nav, Project Knowledge persisted across reload, SEO editor, inline SVG QR, Version Card + follow-up chips + 1-tap Restore) plus the full v2.1 zero-regression suite.
- Fresh audit screenshots in `DOCS/screenshots/v30-*.png`; audit fixes: Home screenshot scroll container, Publish tab strip scrolls instead of clipping, duplicate inspector header removed on the sheet.
- Release 3.0.0.

### V3.1-M1 — OKLCH depth system, Geist, multi-ring shadows, SVG Aurora
- `src/index.css`: semantic OKLCH ladder (`--bg-depth/base/primary/secondary/muted/translucent`, `--fg-*`, `--border-depth`, `--bg-accent`), legacy `--c-*` tokens aliased onto it, 4 multi-ring shadows, calm motion curves, `.t-*` type scale, `.skel` shimmer. Geist / Geist Mono bundled (fallback Inter / JetBrains Mono).
- `store/theme.ts` + `AuroraBackdrop` + `AppearancePanel`: Dashboard Background presets (Classic Aurora, Soft Horizon, Warm Peach, Minimal Monochrome, Custom) persisted in `unq.theme.*`.

### ADR-018 Alias legacy tokens onto the OKLCH ladder
Rewriting 150+ components to new class names would risk regressions; aliasing `--c-bg/panel/subtle/raised/line/fg/muted/faint` gives the whole app the new depth instantly while new code uses `bg-primary`, `text-fg-tertiary`, `shadow-xs-surface`. Weight is applied via `font-variation-settings: "wght" 450` on body and reset to `normal` for bold/semibold/headings so Geist weights still work.

### V3.1-M2 — Native mobile navigation, launchpad, Projects & Chats views, skeletons
- Routes `#/`, `#/projects`, `#/chats`, `#/p/:id` (`parseRoute` now returns `view`); `MobileBottomNav` floating pill on <768px; header = Workspace Switcher pill + account avatar (`useApp.sheet` / `openSheet`).
- Home launchpad on mobile: composer at optical centre `bottom: calc(55dvh - var(--composer-height) - 14px)` (measured by ResizeObserver), `+` menu (Attach · Import project · Add context · Databases), `Build ▾` mode popover (Build / Chat [Free] / Plan), inverse 36px send.
- `ProjectsView`, `ChatsView` (filters All/Unread/Scheduled/Archived; `ProjectMeta.archived`), `Skeleton` loaders (280ms on view switch, plus Suspense/workspace loading), desktop sidebar gains Home/Projects/Chats links.

### V3.1-M3 — Swipe workspace, inset desktop canvas, chat polish
- `workspace/Body.tsx`: mobile workspace is a `100dvw` horizontal **scroll-snap strip** (Chat ⟷ Preview), no bottom tab bar; `useApp.mobilePane` mirrors scroll position; `requestTab` glides programmatically. Code mode keeps a floating `‹ Studio` pill and an `Open code` overflow item.
- Mobile top bar: 44px Close (X), centred project pill, 44px `›/‹` arrow. `MobilePreviewBar`: `‹ Chat`, `Click to add`, `…` overflow (Refresh, Change page, History, Share, Social & search, Preview in new tab), blue Publish.
- Desktop: `SplitPane` gains `minPx/maxPx/inset` (chat rail 30%, 320–768px, 8px hit seam); preview lives in an 8px `--bg-depth` gutter with 16px radius, hairline border and xl shadow; top bar segmented Preview | Code and 32px blue Publish.
- Chat: user bubble `24px/4px` radius on `bg-secondary`; AI prose `16/22 max-w-788`; follow-up chips are a 32px horizontal scroller above the composer.

### V3.1-M4 — Agent transparency (Timeline | + Changes)
- `core/ai/activity.ts` (pure, tested): Timeline (Thought for Xs, Read, Created/Edited/Deleted, Typecheck / Build, Questions answered), Changes (applied ops with before/after) and the `Worked for Xm Xs · N steps · N tokens` summary.
- `ui/chat/ActivityInspector.tsx` opened via `useApp.openActivity(id, tab)` from the quiet `Used X tools ›` row and the Version card's **Details** button; Changes cards expand into a syntax-coloured, line-numbered green/red diff with View file + copy path.
- Version card restyled (`bg-primary rounded-xl 1px --border-depth`) with Details · Preview · Restore.

### V3.1-M5 — Account menu, preferences, connectors hub, workspace settings
- `store/prefs.ts` (`unq.prefs`): language, chat suggestions, tips, **message queue** (ChatPanel queues sends while busy and auto-runs them, Composer `queueing`), **generation-complete sound** (Web Audio chime), global Instructions, Memory, and 3-state **agent permissions** (`gate()` enforced for *Project edits* and *Publishing*; *Build/Auto-heal* and *Connectors* are stored and surfaced for the agent/connector UI).
- `core/ai/userContext.ts` injects Instructions + Memory + enabled Skills into every prompt (`prompts.ts`). Skills live in IndexedDB `unq-skills` (`core/skills.ts`).
- `AccountMenu`, `AccountSettings`, `ConnectorsHub`, `WorkspaceSettings` are driven by `useApp.sheet` and mounted in `App.tsx`.

### ADR-019 Personalization context lives in core/ as a plain module
`prompts.ts` must not import stores; the prefs store pushes into `core/ai/userContext.ts` on every change (`subscribe`).

### V3.1-M6 — Chromium E2E, visual QA, release 3.1.0
- `scripts/e2e.mjs`: 147 checks (v2.1/v3.0 suite adapted to the new shell + a v3.1 section: OKLCH tokens resolved by colour (the production CSS minifier serialises `oklch()` as `lab()`, so tokens are compared by resolved pixels, not text), Light/Dark, Dashboard Background, mobile pill dock, skeleton, Projects/Chats filters, scroll-snap swipe, preview bar, Timeline/Changes diff, Account settings, Connectors, inset desktop canvas, hover-only cards, zero overflow, zero console errors).
- Fresh `DOCS/screenshots/v31-*.png` inspected; visual fixes: preview-bar pills no longer wrap, launchpad regained the template chip row.
- Baseline repair: upstream commit `fdcf855` had overwritten `src/lib/qrcode.ts` with its test file; the implementation was restored and the jsqr-free test moved to `qrcode.test.ts`.
- Release 3.1.0.

### V3.2-M1 — Glass theme, custom Select + Color Studio, haptics opt-in
- New glass design system in `src/index.css` (`.glass`, `.glass-pop`, `.glass-sheet`, `.glass-pill`, `.glass-field`: `blur(18px) saturate(160%)`, hairline luminous `oklch` border, inner top highlight) applied to composers, bottom-nav pill, modals/drawers, bottom sheets and popovers in Light + Dark.
- Accent moved from ember-orange to refined indigo (`#5b5bd6` / dark `#8f8cff`); neutral ramp tinted to hue 275; Aurora presets re-tuned (no pink/orange clashes); default custom gradient is blue→violet.
- `SelectSheet` replaces native `<select>` (Settings category switcher, Language, MCP transport, Inspector weight, Git tab via API-compatible `Select`).
- `ColorStudio`/`ColorField` replace every `<input type=color>` (Appearance, Theme Studio, Custom Provider, Inspector, Features).
- Haptics are strictly opt-in and OFF by default (`unq.haptics === '1'`); sheet drag no longer vibrates.
- ADR-020: native form controls are banned in UI code; use SelectSheet / ColorField.

### V3.2-M2 — Calm model picker, official full-colour icons, full-sheet swipe physics
- `ModelPicker` (still `src/ui/chat/ModelPicker.tsx`): new default **Recommended** tab grouped by purpose (`modelGroups.ts`); rows show only logo + name + ONE subtle capability pill (or the active check); context/cost/vision/tools badges removed; star only on hover/when favourited.
- Icons: `scripts/gen-brand-svgs.mjs` now emits `BRAND_COLOR_SVGS` (official multi-colour artwork), `BRAND_HEX` (official hex for single-path marks) and 10 connector brands (GitLab, Cloudflare Pages, Netlify, Supabase, Firebase, Stripe, Neon, Upstash, Resend, Clerk) via devDependency `simple-icons`. `BrandGlyph` never forces greyscale; only black-by-design marks (`ink`: GitHub, Vercel, xAI, Ollama, Resend, Moonshot) follow the text colour. CDN fallback tries `-color.svg` first and only inverts the mono variant.
- `BottomSheet`: native `touchstart/move/end` (non-passive) full-sheet swipe — when the inner scroller is at `scrollTop<=0` a downward drag from anywhere translates the sheet with rubber-band resistance and dismisses past threshold/velocity; horizontal scrollers, sliders, inputs and `[data-no-sheet-drag]` never start a drag; momentum scrolling + `overscroll-behavior: contain` on `.sheet-scroll`.

### V3.2-M3 — Mobile swipe shell + real live template previews
- `MobileShell` (new, `src/ui/layout/`): below 768px App renders Home/Projects/Chats as three `scroll-snap-x mandatory` panes; swiping is native momentum scrolling, `MobileBottomNav` indicator follows the finger via `--nav-progress`, and the hash route is committed after the gesture settles (110 ms debounce, not while touching). Tab taps scroll smoothly. Inner horizontal scrollers keep their pan. No route skeleton flash on mobile.
- Home template cards are now `TemplateCard`: **real** compiled previews — `templatePreview.ts` builds the template with the in-browser esbuild engine (serial queue + session cache) and renders it in a `sandbox="allow-scripts"` `srcDoc` iframe laid out at 1280×800, scaled with `transform: scale()`, `pointer-events: none`, lazy via `IntersectionObserver`. The Preview modal shows the same frame, interactive. `TemplateArt` wireframes were deleted.
- ADR-021: swipe navigation uses native scroll-snap (compositor-driven) instead of JS touch tracking so nested scrollers never conflict.

### V3.2-M4 — Clean message stream, 2-row composer, / skills, working mic
- **Parser:** `MessageParser.parseMessageText(text, streaming)` splits assistant text into prose + tool segments. Handles `<|tool_call:start|>…<|tool_call:end|>` (JSON or loose), `<create_file|update_file|patch_file|delete_file>`, fenced and bare `<<<<<<< SEARCH / ======= / >>>>>>> REPLACE`, stray `</patch_file>`, unterminated blocks and half-typed tags while streaming. `MessageView` renders text through `AssistantText` → Markdown prose + collapsible `ToolCard`s (Create / Rewrite / Patch + Diff). Markdown gained real headings, blockquote, hr, tighter spacing, syntax-highlighted fences (`highlight.ts`) with Copy.
- **Composer:** unified balanced 2-row glass card (borderless auto-grow textarea `Ask for a change... (@ files, / skills)`; bottom bar: `+` menu · Mic · `Build ⌄` mode pill (Build/Plan/Ask) · model pill · circular inverse Send). Attach, Mention, Skills, Enhance and Rules moved into the `+` menu.
- **`/` Skills:** `SlashSkillsMenu` (built-in 8 + installed skills, fuzzy filter, ↑↓/Enter/Tab/Esc, touch). Selection becomes a removable pill (`useComposerSkills`); `chat.send` injects them into the prompt via `userContext.turnSkills` (“Active skills for THIS request”).
- **Voice:** `useVoiceInput` (Web Speech API) streams interim words into the textarea, pulsing `Listening…` pill, toast when unsupported or mic denied. `useSpeech.ts` removed.

### V3.2-M5 — Connectors hub with official icons + full-stack Supabase engine
- **Connectors Hub** rewritten: 14 branded connectors (GitHub, GitLab, Cloudflare Pages, Netlify, Vercel, Supabase, Firebase, Stripe, Neon, Upstash, Resend, Clerk, OpenAI, Anthropic) with official full-colour `BrandGlyph` tiles. `Connect` expands a real credential form (secrets AES-GCM in the Key Vault, shared with Publish for the six deploy services), **Test connection**, **Enable** toggle, Disconnect. **+ Add custom** creates unlimited REST / Webhook / Remote-MCP connectors (name, type via SelectSheet, URL, auth header + secret) with Test / toggle / Remove.
- **Supabase full-stack engine** (`src/services/supabase/`): `Scaffold full-stack` writes the typed client (`/src/lib/supabase.ts`, env-driven, null-safe), `/.env`, `useSession`, `useTable` (CRUD + Realtime), `AuthForm`, `SetupNotice` and `/supabase/migrations/0001_init.sql`; SQL generator (RLS owner policies + `supabase_realtime`) with Run (Management API) / Copy / SQL-editor fallback; `.env` `VITE_*` values are injected into the live preview via `BuildInput.env` → `import.meta.env`; agent prompt now has Full-stack rules + a Connected Supabase block (URL, client/env presence, known tables). New `Full-stack` template and showcase category.
- ADR-022: public `VITE_*` env values reach the preview through the compile `define` (never through the network) and only the anon key may be scaffolded (service_role is refused).

## 3.3.0 — True Lovable mobile UX + CORS proxy
- M1 single-viewport mobile Home, templates moved to Projects → New project, one FAB per tab. M2 `SwipePager` zero-overlap pager + Lovable spring tokens. M3 model selector overhaul (no autofocus, single scroller, opaque header, drag-dismiss rule, dedupe). M4 Home→Chat first-message fix, hammer removed. M5 `functions/api/proxy.ts` + `src/services/llm`. M6 e2e + docs.
- **ADR-3.3-1 — transform pager over scroll-snap.** Scroll-snap panes shared one scroll container with `position: fixed` children, so headers/FABs of neighbouring panes bled through and focus/scrollIntoView could silently move the strip (the Home→Preview jump). A clipped transform track with `contain: layout paint` panes makes overlap structurally impossible and gives spring physics we control. Cost: we own the touch engine (axis lock, rubber band, settle) — unit-tested in `pager.test.ts`, covered by CDP-touch e2e.
- **ADR-3.3-2 — proxy as an envelope POST.** A `{url, method, headers, body}` envelope keeps upstream auth headers out of the URL, allows one same-origin endpoint, and lets the function validate the target before any network I/O. Streaming works because the function returns the upstream body untouched.

## 3.3.1 — ground-truth audit + strict doc-sync law
- Docs audited against code; headers fixed; honest VERIFIED/PARTIAL/MISSING table in `DOCS/08`.
- **ADR-3.3.1-1 — doc-sync is machine-enforced, not honour-system.** `scripts/verify-docs.mjs` now (a) requires one version across `package.json`, README H1, PROGRESS H1, HANDOFF `**State:**`, newest CHANGELOG heading; (b) inspects `git status` (or `--strict-diff[=ref]` for `ref..HEAD` in CI) and fails when any non-test file under `src/ functions/ scripts/` changed without DOCS/06 + CHANGELOG + PROGRESS + HANDOFF (+ DOCS/02 on added/removed/renamed files). Test-only edits are exempt (no behaviour change). Consequence: a 1-line behaviour fix still needs a doc line — intended.
- e2e: the desktop Project-settings failure was a test bug (Enter on the picker's first row opens the Settings hub; its scrim blocked the toolbar). OKLCH check #7 compared against a retired accent value.

## 3.4.0 — resilient streaming & resumable write engine
- **ADR-3.4-1 — interruption is data, not an exception.** Previously any mid-stream failure threw and the store wrote "nothing was written" over the streaming card. Now `runResilient` converts cut-offs into `InterruptedOp`s and `runTurn` *returns* them (throwing only when nothing was produced) so applied files, checkpoints and partial content survive. Trade-off: callers must read `result.error` / `result.interrupted` (the chat store does).
- **ADR-3.4-2 — continuation via tail context, not full replay.** Re-sending the whole raw reply would cost O(file) tokens per retry; the last 25 lines plus a strict "next line only" instruction is ~constant cost, and de-duplicated stitching absorbs the model's typical 1–3 line repeat.
- **ADR-3.4-3 — locks short-circuit recovery.** Resuming a locked file would spend tokens for a write that `applyOp` must refuse anyway.

## 3.5.0 — agent tools, real TypeScript checker, preview telemetry 2.0, honest receipts
- **ADR-3.5-1 — one tool catalogue, four serialisers.** Tools are data (`TOOL_SPECS`); each wire protocol only differs in envelope. Streaming accumulation is protocol-specific but yields the same `ToolCall`. XML stays as the universal fallback so non-tool models keep working.
- **ADR-3.5-2 — type-check in a lazy worker, declare bare imports as `any`.** Shipping npm typings would be hundreds of MB; declaring only the *bare specifiers actually imported* keeps relative-import errors real (a blanket `declare module '*'` would have hidden missing local files — caught by the unit test).
- **ADR-3.5-3 — receipts cannot lie.** A skipped required check yields `unverified`, never `verified`.
- Bridge: `innerText` falls back to `textContent` (jsdom/odd documents).

## 3.6.0 — trust/safety + full-stack + brain core logic (no UI yet)
- **ADR-3.6-1 — logic before pixels, honestly labelled.** Leak scanner, hunk diff, BM25/re-export brain, npm search, ERD/seed SQL and WCAG math ship as pure, unit-tested core modules so UI can be layered without rework; every one is tagged PARTIAL in DOCS/08 because no screen consumes it yet.
- **ADR-3.6-2 — hunks are change groups, not patch offsets.** `applyHunks` rebuilds text from diff parts, so any subset applies exactly with no offset drift.
- **ADR-3.6-3 — test fixtures for secrets are assembled at runtime** to keep key-shaped literals out of git (GitHub push protection) and out of our own scanner.

## 3.6.1 — 100x master roadmap (docs only)
- **ADR-3.6.1-1 — one roadmap file with an auditable status per capability.** `DOCS/10-100X-MASTER-ROADMAP.md` is the single plan for the owner's 41 capabilities; each row is mapped to real files and a status from the AGENTS.md vocabulary, and the §6 tally must be regenerated with any status change. Rationale: v3.5/v3.6 shipped modules with no production importers; credit now requires importer + UI + test.
- **ADR-3.6.1-2 — Track A/B split is a rule, not a hope.** Server-dependent capabilities (#21, #22, #30, #31) are `TRACK-B` and may only land behind `IRuntimeEngine`/`IStorageAdapter`/`IAuthProvider`; a static build with no adapter must stay fully functional.
- Audit facts recorded: no `typecheckWorker` chunk in `dist/assets`; `isDestructiveSql` absent; main chunk 616.16 kB; vitest 53 files / 655 tests.

## 3.7.0 — Milestone B: autonomous verify loop wired end-to-end
- **ADR-3.7.0-1 — tools travel on the wire, with a transparent XML fallback.** `StreamRequest.tools/rawMessages` + `StreamChunk{tool-call|tool-fallback}`; a tool-schema rejection re-issues the request in the XML protocol instead of failing the turn. Plain-text callers are untouched.
- **ADR-3.7.0-2 — executors are pure and dependency-injected** (`toolExecutors.ts`): build, TypeScript, preview and user interaction use injected ports, so the same code runs in the app and against fakes. Mutations pass through `applyOp` (locks). At Milestone B completion `ask_user`/`update_rules` still returned honest not-available results; the later unversioned Milestone C handoff continuation is documented above.
- **ADR-3.7.0-3 — verify orchestration lives in `store/autoVerify.ts`, bridge access through `store/previewPorts.ts`** to keep `ui → store → core` (the store never imports the ui). The legacy `runAgentLoop` stays exported and unit-tested; the store now drives `runVerifyLoop` + `runToolLoop`.
- **ADR-3.7.0-4 — native CodeMirror diagnostics instead of `@codemirror/lint`.** A `StateField` + `Decoration.mark` + `gutter` + `hoverTooltip` keeps the bundle minimal; the scheduler cancels stale results so rapid typing never shows outdated errors.
- **ADR-3.7.0-5 — the receipt never over-claims.** `Visual` is never `ok` automatically (a screenshot is captured, not judged), so it is `skipped` / `unsupported`; it is excluded from the required checks exactly as in `buildReceipt`.
- **ADR-3.7.0-6 — smart routing is opt-in and limited to cheap tasks** (`utilityConfig()`: prompt enhancer + inline ⌘K); builds keep the flagship model; missing key ⇒ silent fallback.
