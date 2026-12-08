# UnQStudio Whole-App UI Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apply the approved, behavior-preserving craft pass across UnQStudio so each major surface has a clear task/state hierarchy and a consistent, restrained visual language on desktop and mobile.

**Architecture:** Keep the existing React 19 / Tailwind 4 / Vite architecture and `ui → store → core` layering. Refine shared CSS and primitives first, then apply them to launch surfaces, Workspace, Settings, and Publish; preserve routes, state contracts, local-first storage, and all existing actions. Finish with browser regression coverage and required documentation sync.

**Tech Stack:** React 19, TypeScript, Tailwind 4, Zustand, Vitest + Testing Library, Playwright E2E, existing CSS custom properties.

**Spec:** `docs/superpowers/specs/2026-12-07-unqstudio-whole-app-ui-polish-design.md`

## Global Constraints

- Keep Geist UI / Geist Mono, the logo, neutral surface ladder, light/dark themes, and indigo signature accent; keep the user-selected Aurora preference functional but restrained.
- Use solid semantic accents; preserve semantic success/warning/error cues and do not make color the only state signal.
- Remove decorative gradient headlines, broad ambient page washes, glow shadows, routine hover-lift / entrance choreography, and non-overlay glass blur from refreshed surfaces; keep brief, state/action-driven motion and respect reduced motion.
- No rebrand, feature removal, new dependency, route change, persisted-key change, backend/storage/auth/publishing capability, or change to `ui → store → core` layering.
- Preserve English product copy, mobile safe areas / keyboard handling / workspace swipe, visible focus, accessible names, and touch targets; check 320px, 390px, intermediate/tablet, 1440px, portrait and landscape, light and dark.
- Preserve all Composer and Preview controls listed in the approved spec. Move low-frequency utilities only into existing discoverable menus; do not remove capabilities.
- Keep source-file additions to zero if practical by extending the existing test files listed below. If a new source/test file becomes necessary, add its purpose to `scripts/codemap-purposes.mjs`, run `npm run docs:map`, and update `DOCS/02-CODEBASE-MAP.md` before verification.
- This checkout already contains uncommitted Project Rules / clarification work and documentation edits. Do not reset, clean, overwrite, or lose those changes. In particular, preserve the behavior in `src/ui/chat/ChatPanel.tsx`, `src/ui/project/ProjectSettings.tsx`, and the Project Rules / clarification files. The user explicitly instructed “Continue and push to GitHub,” overriding the earlier defer-commit boundary: inspect the exact staged diff, include only the approved polish and preserved Project Rules/clarification scope, and commit/push only the current Arena branch. A missing browser is a QA limitation to disclose, not a reason to claim QA or silently defer the requested push.
- For each source/UI change, sync `DOCS/04-UI-AND-DESIGN-SYSTEM.md`, `DOCS/09-UIUX-MASTER-SPEC.md`, `DOCS/06-CHANGELOG-AND-ADRS.md`, `CHANGELOG.md`, `PROGRESS.md`, and `HANDOFF.md` before a commit; keep version references at 3.10.0. Add an ADR note for the approved visual decision. Run `npm run verify:docs`.
- Chromium installation already failed with `ECONNRESET`; check whether a browser executable is present rather than retrying the failed download. If absent, report E2E/browser visual inspection as `ENV-LIMITED` and do not claim those checks passed.

## Review Focus

1. **Narrow / long-content layouts:** 320px phone, 390px phone, phone landscape, and long project/template/model names must not create horizontal overflow, overlapping controls, or clipped focus rings. Cover in Tasks 2, 4, and 7.
2. **Theme and user preference combinations:** light, dark, warm accent, and Aurora preference must retain contrast and persist as before. Cover in Tasks 1, 2, 5, and 7.
3. **Empty, loading, failure, and no-model states:** each must state what happened and expose a useful next action; missing-model chat keeps both setup and Retry paths. Cover in Tasks 2, 3, and 7.
4. **Keyboard and reduced motion:** menus/dialogs remain reachable, dismiss with Escape, return focus where applicable, and honor `prefers-reduced-motion`. Cover in Tasks 1, 5, and 7.
5. **Touch / keyboard / safe-area interaction:** mobile bottom navigation, sheets, workspace panes, composer, and preview controls stay reachable in portrait, landscape, and with the on-screen keyboard. Cover in Tasks 2–7.

---

### Task 1: Shared visual language and primitives

**Files:**
- Modify: `src/index.css`
- Modify: `src/ui/primitives/Button.tsx`
- Modify: `src/ui/primitives/Field.tsx`
- Modify: `src/ui/primitives/Misc.tsx`
- Modify: `src/ui/primitives/Tabs.tsx`
- Modify: `src/ui/primitives/Modal.tsx`
- Modify: `src/ui/primitives/Popover.tsx`
- Modify: `src/ui/primitives/Toast.tsx`
- Modify: `src/ui/primitives/BottomSheet.tsx`
- Modify: `src/ui/primitives/Skeleton.tsx`
- Modify: `src/ui/primitives/SelectSheet.tsx`
- Modify: `src/ui/primitives/ColorStudio.tsx`
- Modify: `src/ui/primitives/Tooltip.tsx`
- Test: `src/ui/primitives/primitives-v3.test.tsx`
- Test: `src/ui/primitives/sheetSwipe.test.ts`
- Test: `src/ui/primitives/pager.test.ts`
- Test: `src/store/theme.test.ts`
- Docs: the Global Constraints documentation-sync set.

**Interfaces:**
- Consumes: existing `--bg-*`, `--fg-*`, `--c-*`, `--shadow-*`, `data-accent="warm"`, `Button` variants, `Modal` / `Drawer` / `BottomSheet`, `Tabs` / `Segmented`, and Floating UI menu contracts.
- Produces: the same exported props, tokens, focus behavior, dismissal behavior, and mobile-sheet interfaces, with solid semantic accents and quieter surfaces. No store, route, or persistence changes.

- [x] **Step 1: Write failing primitive contract tests.** In `primitives-v3.test.tsx`, add tests asserting (a) `Button variant="accent"` uses a solid accent foreground/background and no `grad-accent` / `shadow-glow-accent`, (b) a checked `Switch` and selected `Tabs` state have a semantic accent without gradient/glow, and (c) `Modal` keeps a named dialog and Escape dismissal, while `BottomSheet` locks body scroll and restores it on close. Keep existing reduced-motion behavior covered.
- [x] **Step 2: Run the primitive tests and observe the intended RED.** Run: `npx vitest run src/ui/primitives/primitives-v3.test.tsx`. Expected: new class-contract assertions fail on current gradient/glow classes; existing behavior tests still execute.
- [x] **Step 3: Refine shared CSS and primitives.** Keep semantic token values and theme preference intact; remove the global ambient washes and decorative elevation/motion helpers from refreshed shared surfaces; make non-overlay `glass` / composer / nav surfaces solid; retain only restrained separation on true overlays. Make `Button` accent, `Switch`, selected tabs, `Section`, and `EmptyState` use solid semantic accent treatments. Preserve focus, disabled, keyboard, safe-area, and sheet physics contracts.
- [x] **Step 4: Run the focused suites.** Run: `npx vitest run src/ui/primitives/primitives-v3.test.tsx src/ui/primitives/sheetSwipe.test.ts src/ui/primitives/pager.test.ts src/store/theme.test.ts`. Expected: PASS; existing sheet and pager interaction assertions remain unchanged.
- [x] **Step 5: Sync shared design documentation.** Update the six required docs with the actual new token/effect rules and note the approved visual decision in `DOCS/06-CHANGELOG-AND-ADRS.md`; do not claim browser-verified contrast yet.
- [x] **Step 6: Verify and review the staged scope.** Run `npm run verify:docs`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, and (when Chromium is available) `npm run e2e`. Expected: each runnable gate exits 0; E2E is explicitly reported blocked if Chromium remains unavailable.
- [x] **Step 7: Include the verified work in the requested combined branch commit.** The complete staged scope was reviewed; the combined commit is recorded with Task 7.

---

### Task 2: Home, navigation, Projects, Chats, templates, and import entry points

**Files:**
- Modify: `src/ui/home/Home.tsx`
- Modify: `src/ui/home/MobileHome.tsx`
- Modify: `src/ui/home/AuroraBackdrop.tsx`
- Modify: `src/ui/home/ProjectsView.tsx`
- Modify: `src/ui/home/ChatsView.tsx`
- Modify: `src/ui/home/ProjectCard.tsx`
- Modify: `src/ui/home/TemplateCard.tsx`
- Modify: `src/ui/home/NewProjectSheet.tsx`
- Modify: `src/ui/home/ImportModals.tsx`
- Modify: `src/ui/home/AboutFaq.tsx`
- Modify: `src/ui/layout/AppSidebar.tsx`
- Modify: `src/ui/layout/WorkspaceSwitcher.tsx`
- Modify: `src/ui/layout/MobileBottomNav.tsx`
- Test: `src/ui/home/home-v3.test.tsx`
- Test: `src/ui/layout/shell.test.ts`
- Test: `src/lib/chatFilters.test.ts`
- Test: `src/store/app-routes.test.ts`
- Docs: the Global Constraints documentation-sync set.

**Interfaces:**
- Consumes: Task 1 primitives; current project and chat stores, `startProjectFromPrompt`, `navigateToView`, showcase/template registry, existing filters and route contracts.
- Produces: one clear Home start composer; compact empty/loading/list treatments; the existing Templates & Showcase, New Project, template, GitHub, and ZIP paths remain reachable. No project model/store shape or route change.

- [x] **Step 1: Add failing Home and list assertions.** Extend `home-v3.test.tsx` with `it('shows one primary composer without competing starter/template rows in the Home hero')`; assert exactly one `[data-hero-composer]`, no hero `[data-starter-chips]` / `[data-template-chips]`, and one obvious submit action. Add a preservation assertion that the Templates & Showcase and New Project sheet still expose template and GitHub/ZIP import entry points. Add empty Projects/Chats assertions that the copy and next action remain present without a decorative dashed container.
- [x] **Step 2: Run the Home tests and observe the intended RED.** Run: `npx vitest run src/ui/home/home-v3.test.tsx`. Expected: the hero-duplication and empty-container assertions fail against the current UI; template/filter helper tests still run.
- [x] **Step 3: Refine Home and list surfaces.** Make the hero composer the sole primary start choice. Keep starter/template choices secondary through the existing showcase and New Project flow. Keep Aurora optional and restrained. Reduce card lift, gradients, and decorative surfaces; make loading / empty / populated states distinct; preserve search, sort, filtering, star/pin, rename, delete, archive/unread actions, project card menus, and touch-safe row sizing. Keep mobile navigation, safe areas, swipe shell, and FAB visibility rules intact.
- [x] **Step 4: Run focused regression tests.** Run: `npx vitest run src/ui/home/home-v3.test.tsx src/ui/layout/shell.test.ts src/lib/chatFilters.test.ts src/store/app-routes.test.ts`. Expected: PASS, including template categories and Home / Projects / Chats pane ordering.
- [x] **Step 5: Sync Home/navigation docs and changelog.** Record the new hierarchy and the retained template/import paths in the required docs; no product-feature or route claims.
- [x] **Step 6: Run repository gates before any commit.** Run the Task 1 verification list. Expected: all runnable checks pass; report browser QA as environment-limited unless the E2E command runs.
- [x] **Step 7: Include the verified work in the requested combined branch commit.** The complete staged scope was reviewed; the combined commit is recorded with Task 7.

---

### Task 3: Chat, composer, activity, and recovery hierarchy

**Files:**
- Modify: `src/ui/chat/ChatPanel.tsx`
- Modify: `src/ui/chat/Composer.tsx`
- Modify: `src/ui/chat/MessageView.tsx`
- Modify: `src/ui/chat/BuildActivityCard.tsx`
- Modify: `src/ui/chat/ActivityInspector.tsx`
- Modify: `src/ui/chat/VerifyReceiptBadge.tsx`
- Modify: `src/ui/chat/VersionCard.tsx`
- Modify: `src/ui/chat/FollowUpChips.tsx`
- Modify: `src/ui/chat/ChatSettings.tsx`
- Modify: `src/ui/chat/ModelPicker.tsx`
- Modify: `src/ui/chat/ModelPill.tsx`
- Modify: `src/ui/chat/SlashSkillsMenu.tsx`
- Test: `src/ui/chat/composer-v32.test.tsx`
- Test: `src/ui/chat/recovery.test.tsx`
- Test: `src/ui/chat/verifyReceipt.test.tsx`
- Test: `src/ui/chat/clarification.test.tsx`
- Test: `src/ui/chat/picker.test.tsx`
- Test: `src/core/ai/activity.test.ts`
- Test: `src/core/ai/chat-v3.test.ts`
- Docs: the Global Constraints documentation-sync set.

**Interfaces:**
- Consumes: Task 1 primitives; existing `Composer` props and `useChat` state/actions, including the current clarification state and `answerClarification` behavior in the dirty worktree.
- Produces: clearer task/progress/recovery hierarchy with unchanged chat message, composer, queue, model, mode, and retry contracts. No chat store shape or persistence change.

- [x] **Step 1: Add failing Composer and status presentation assertions.** Extend `composer-v32.test.tsx` with `it('keeps every composer action while using one solid primary send action')`; assert Add, image attachment, `@` context, `/` skills, voice, enhance, mode, and model remain discoverable; render a busy+queueing state and assert Queue message + Stop generating remain available; assert the primary send action has no gradient/glow class. Extend `recovery.test.tsx` to assert recovery actions stay enabled/disabled according to the existing busy/streaming states and remain separately labelled.
- [x] **Step 2: Run the focused chat tests and observe RED.** Run: `npx vitest run src/ui/chat/composer-v32.test.tsx src/ui/chat/recovery.test.tsx`. Expected: the new solid-send assertion fails on the current composer styling; existing recovery tests pass.
- [x] **Step 3: Refine chat surfaces only.** Make the current request, streaming/progress, actionable error, verification receipt, recovery, and next-step hierarchy easier to scan. Keep model/mode, mentions, skills, image/voice input, prompt enhancement, queued prompts, stop, undo, clarification answer/skip, and no-model setup + Retry behavior. Preserve honest `Verified` / `Needs attention` / `Unverified` distinctions. Preserve the pre-existing Project Rules clarification wiring in `ChatPanel.tsx`; do not rewrite or drop it.
- [x] **Step 4: Run chat-focused regression tests.** Run: `npx vitest run src/ui/chat/composer-v32.test.tsx src/ui/chat/recovery.test.tsx src/ui/chat/verifyReceipt.test.tsx src/ui/chat/clarification.test.tsx src/ui/chat/picker.test.tsx src/core/ai/activity.test.ts src/core/ai/chat-v3.test.ts`. Expected: PASS with existing capabilities, picker keyboard/search/favorites, and no false-verified states.
- [x] **Step 5: Sync chat/workspace design notes and changelog.** Update the required docs before commit; retain the current 3-zone chat layout rule and clarify only the visual treatment/hierarchy.
- [x] **Step 6: Run repository gates before any commit.** Run `npm run verify:docs`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, and `npm run e2e` if Chromium is available. Expected: all runnable checks pass; no browser-verification claim without actual E2E output.
- [x] **Step 7: Include the verified work in the requested combined branch commit.** Project Rules / clarification work was preserved, and the complete staged scope was reviewed.

---

### Task 4: Workspace chrome, Preview, and Code tools

**Files:**
- Modify: `src/ui/workspace/Workspace.tsx`
- Modify: `src/ui/workspace/Body.tsx`
- Modify: `src/ui/workspace/TopBar.tsx`
- Modify: `src/ui/workspace/MobilePreviewBar.tsx`
- Modify: `src/ui/workspace/RightPanel.tsx`
- Modify: `src/ui/workspace/HistoryPanel.tsx`
- Modify: `src/ui/workspace/ProjectSwitcher.tsx`
- Modify: `src/ui/primitives/SplitPane.tsx`
- Modify: `src/ui/theme/ThemeStudio.tsx`
- Modify: `src/ui/preview/Preview.tsx`
- Modify: `src/ui/preview/PreviewToolbar.tsx`
- Modify: `src/ui/preview/Inspector.tsx`
- Modify: `src/ui/preview/VisualInspector.tsx`
- Modify: `src/ui/code/CodeMode.tsx`
- Modify: `src/ui/code/CodeEditor.tsx`
- Modify: `src/ui/code/EditorPane.tsx`
- Modify: `src/ui/code/FileTree.tsx`
- Modify: `src/ui/code/SearchPanel.tsx`
- Modify: `src/ui/code/DiffViewer.tsx`
- Modify: `src/ui/code/TokenInspector.tsx`
- Test: `src/ui/preview/preview-v3.test.ts`
- Test: `src/ui/code/tsDiagnostics.test.ts`
- Test: `src/ui/primitives/primitives-v3.test.tsx`
- Docs: the Global Constraints documentation-sync set.

**Interfaces:**
- Consumes: Task 1 tokens/primitives and Task 3 chat hierarchy; unchanged `usePreview`, `useWorkspace`, VFS, bridge, route, inspector, editor, history, and publish actions.
- Produces: grouped Workspace actions and distinct blank/building/error/ready states without dropping any toolbar, Preview, Code, or history capability. No preview bridge/store/persistence contract changes.

- [x] **Step 1: Add a failing PreviewToolbar contract test.** Extend `preview-v3.test.ts` using `createElement` + Testing Library (no new test file): assert the toolbar keeps Back/Forward/Reload, route, Viewport, Visual edit, Console, popout/fullscreen, screenshot, zoom, rotation, custom viewport, and appearance controls; assert the refreshed toolbar surface no longer uses a broad `backdrop-blur-xl` treatment. Keep the route/bridge tests intact.
- [x] **Step 2: Run the Preview test and observe RED.** Run: `npx vitest run src/ui/preview/preview-v3.test.ts`. Expected: the current blur-surface assertion fails while existing route/inspector tests pass.
- [x] **Step 3: Refine Workspace, Preview, and Code hierarchy.** Group frequent actions by task; leave low-frequency actions discoverable in existing menus. Keep the mobile Chat ⇄ Preview swipe, pane indicator, safe-area bar, viewport selection, route navigation, visual edit, console, popout/fullscreen, screenshot, zoom, rotation, appearance, code search, diagnostics, editor tabs, file tree, diffs, tokens, and history. Keep all controls labelled and reachable at narrow widths.
- [x] **Step 4: Run focused tests.** Run: `npx vitest run src/ui/preview/preview-v3.test.ts src/ui/code/tsDiagnostics.test.ts src/ui/primitives/primitives-v3.test.tsx`. Expected: PASS; route normalization, visual edit payloads, diagnostics, and mobile sheet contracts remain intact.
- [x] **Step 5: Sync Workspace / Preview / Code docs.** Update the required docs with actual grouping and retained control paths. Do not change the bridge contract or claim unrun viewport coverage.
- [x] **Step 6: Run repository gates before any commit.** Run the required docs, typecheck, lint, full tests, production build, and E2E when Chromium exists. Expected: all runnable checks pass.
- [x] **Step 7: Include the verified work in the requested combined branch commit.** The complete staged scope was reviewed.

---

### Task 5: Settings, account, connectors, Project Settings, onboarding, and vault

**Files:**
- Modify: `src/ui/SettingsDrawer.tsx`
- Modify: `src/ui/settings/AccountMenu.tsx`
- Modify: `src/ui/settings/AccountSettings.tsx`
- Modify: `src/ui/settings/AccountTab.tsx`
- Modify: `src/ui/settings/AppearancePanel.tsx`
- Modify: `src/ui/settings/ConnectionsTab.tsx`
- Modify: `src/ui/settings/ConnectorsHub.tsx`
- Modify: `src/ui/settings/DataTab.tsx`
- Modify: `src/ui/settings/DebugTab.tsx`
- Modify: `src/ui/settings/FeaturesTab.tsx`
- Modify: `src/ui/settings/PromptsTab.tsx`
- Modify: `src/ui/settings/ProvidersTab.tsx`
- Modify: `src/ui/settings/registryUi.tsx`
- Modify: `src/ui/settings/WorkspaceSettings.tsx`
- Modify: `src/ui/auth/AccountPill.tsx`
- Modify: `src/ui/auth/AuthModal.tsx`
- Modify: `src/ui/ai/OnboardingWizard.tsx`
- Modify: `src/ui/ai/ProviderKeyForm.tsx`
- Modify: `src/ui/ai/CustomProviderModal.tsx`
- Modify: `src/ui/ai/CustomProviderCards.tsx`
- Modify: `src/ui/ai/VaultUnlock.tsx`
- Modify: `src/ui/project/ProjectSettings.tsx`
- Test: `src/ui/settings/connectors.test.tsx`
- Test: `src/ui/primitives/primitives-v3.test.tsx`
- Docs: the Global Constraints documentation-sync set.

**Interfaces:**
- Consumes: shared primitives; existing settings section ids, `useApp` sheet ids, provider/connector/vault stores, auth, Project Rules, and Project Settings data contracts.
- Produces: consistent settings/account/connectors/onboarding surfaces with unchanged sections, actions, BYOK/local-first behavior, and persistence. No new setting key or connector capability.

- [x] **Step 1: Add failing connector-surface assertions.** Extend `connectors.test.tsx` with `it('uses a solid neutral card surface and preserves brand/connect actions')`; assert a connector card no longer carries the broad `glass` treatment while full-colour brand tiles, category tabs, connection forms, and Add Custom still work.
- [x] **Step 2: Run connector tests and observe RED.** Run: `npx vitest run src/ui/settings/connectors.test.tsx`. Expected: the current `glass` card class assertion fails; connector behavior tests pass.
- [x] **Step 3: Refine settings and account surfaces.** Apply the approved hierarchy, spacing, clear labels, focus, disabled/loading/error states, and restrained surfaces across settings. Keep provider search/configuration, custom providers, connectors, Appearance/Aurora, data, debug, account/cloud sync, auth, onboarding, vault encryption/unlock, and every Project Settings section. Preserve the current Project Rules editor, save/checkpoint behavior, and `PROJECT_RULES_PATH` changes in the dirty worktree.
- [x] **Step 4: Run focused regressions.** Run: `npx vitest run src/ui/settings/connectors.test.tsx src/ui/primitives/primitives-v3.test.tsx`. Expected: PASS, including custom connector add and credential form behavior.
- [x] **Step 5: Sync Settings / account / connectors docs.** Update the required docs with actual surface changes; explicitly leave persisted keys, permissions, auth, and provider behavior unchanged.
- [x] **Step 6: Run repository gates before any commit.** Run `npm run verify:docs`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, and E2E if available. Expected: all runnable checks pass.
- [x] **Step 7: Include the verified work in the requested combined branch commit.** Project Rules behavior and shared documentation edits were preserved; the complete staged scope was reviewed.

---

### Task 6: Publish, share, and command palette surfaces

**Files:**
- Modify: `src/ui/publish/PublishSheet.tsx`
- Modify: `src/ui/publish/GitTab.tsx`
- Modify: `src/ui/publish/DeployTab.tsx`
- Modify: `src/ui/publish/DownloadTab.tsx`
- Modify: `src/ui/publish/SupabaseTab.tsx`
- Modify: `src/ui/publish/SupabaseFullstack.tsx`
- Modify: `src/ui/publish/shared.tsx`
- Modify: `src/ui/CommandPalette.tsx`
- Create: `src/ui/publish/publish-v3.test.tsx`
- Modify: `src/ui/primitives/primitives-v3.test.tsx`
- Modify: `scripts/codemap-purposes.mjs`
- Test: `src/core/deploy/seo.test.ts`
- Test: `src/lib/qrcode.test.ts`
- Generated: `DOCS/02-CODEBASE-MAP.md`
- Docs: the Global Constraints documentation-sync set.

**Interfaces:**
- Consumes: shared primitives and Task 2 New Project/template/import entry points; existing `openPublish` / publish tab state, deploy and export functions, and command-palette actions.
- Produces: restrained, coherent Publish and overlay surfaces while preserving SEO/share, QR, Git, Deploy, Download, Supabase, template preview/remix, import, and command-palette actions. No publishing or backend behavior changes.

- [x] **Step 1: Add failing Publish and palette contract tests.** Created `publish-v3.test.tsx` with `it('keeps all Publish & Share tabs and uses a restrained SEO preview surface')`: seeded `useWorkspace.vfs` with a `VirtualFileSystem` backed by `MemoryAdapter`, opened `PublishSheet`, asserted the Publish / Share & SEO / Download / Git / Supabase tabs, selected Share & SEO, and asserted labelled fields remain while `[data-og-preview]` has no gradient/fuchsia class. In `primitives-v3.test.tsx`, added `it('keeps Command Palette keyboard selection and Escape with a solid selected row')`; asserted search/selection/Escape and no `grad-soft` selected row.
- [x] **Step 2: Run the focused tests and observe RED.** Ran `npx vitest run src/ui/publish/publish-v3.test.tsx src/ui/primitives/primitives-v3.test.tsx`; the expected SEO-preview and palette selected-state class assertions failed while interactions still executed.
- [x] **Step 3: Refine Publish and command-palette hierarchy.** Clarified publish state/action hierarchy while retaining all tabs, validation, logs, errors, QR, SEO, and responsive sheet behavior. Kept palette shortcuts/search/navigation and replaced the decorative SEO preview with a neutral surface. Added the test-file purpose to `scripts/codemap-purposes.mjs` and regenerated `DOCS/02-CODEBASE-MAP.md` with `npm run docs:map`.
- [x] **Step 4: Run focused regressions.** `npx vitest run src/ui/publish/publish-v3.test.tsx src/ui/primitives/primitives-v3.test.tsx src/ui/settings/connectors.test.tsx src/core/deploy/seo.test.ts src/lib/qrcode.test.ts` passed: 5 files / 34 tests.
- [x] **Step 5: Sync Publish / overlays docs and changelog.** Updated the required docs; no new publishing capability is claimed.
- [x] **Step 6: Run repository gates.** `verify:docs`, `tsc --noEmit`, lint, Vitest (62 files / 746 tests), and production build passed (catalog sync skipped; committed snapshot retained). E2E was skipped: no Chromium executable was found, and no browser QA is claimed.
- [x] **Step 7: Commit and push the requested scope after exact staged-diff review.** Committed and pushed to `arena/76aaab25-unqstudio-cm`; no browser QA is claimed.

---

### Task 7: Cross-surface browser regression, final docs, and quality gates

**Files:**
- Modify: `scripts/e2e.mjs`
- Update after browser review: `DOCS/screenshots/v310-polish-*.png` (generated by the existing E2E runner only; do not fabricate or hand-edit screenshots)
- Final sync: `DOCS/04-UI-AND-DESIGN-SYSTEM.md`, `DOCS/09-UIUX-MASTER-SPEC.md`, `DOCS/06-CHANGELOG-AND-ADRS.md`, `CHANGELOG.md`, `PROGRESS.md`, `HANDOFF.md`
- Code-map files only if implementation added/removed a source file or changed an export/store contract: `scripts/codemap-purposes.mjs`, `DOCS/02-CODEBASE-MAP.md`.

**Interfaces:**
- Consumes: completed Tasks 1–6; current production build and existing E2E fixtures, selectors, routes, screenshot conventions.
- Produces: automated evidence for the approved start → chat → preview/recovery → publish journey and a truthful, current documentation / verification record. No product code or dependency changes in this task beyond E2E assertions.

- [x] **Step 1: Add a `whole-app-polish` section to `scripts/e2e.mjs` before changing any UI code in this task.** Added assertions for one hero composer and retained template/import paths; compact Projects/Chats empty states and populated list actions; no-model setup + Retry; Chat / Preview / Code contracts; Settings / connectors / Publish; keyboard + Escape/focus; reduced motion; no overflow / clipped focus at 320×568, 390×844, 844×390, 768×1024, 1024×768, and 1440×900; light/dark and warm accent. No product code changed in Task 7.
- [x] **Step 2: Check browser availability and run the section only if Chromium exists.** `npx playwright install --list` returned no installed browsers; the earlier Chromium download failed with `ECONNRESET`. Per the user's instruction to run browser E2E only if Chromium is available, the section was not launched. Browser QA is `ENV-LIMITED`; no screenshots or pass claim.
- [x] **Step 3: Screenshot review disposition.** Skipped because no Chromium executable exists; no screenshots were generated or represented as visually reviewed.
- [x] **Step 4: Run the full runnable regression suite.** `npm run verify:docs`, `npx tsc --noEmit`, `npm run lint`, `npm test` (62 files / 746 tests), and `npm run build` all passed. Build catalog sync skipped after fetch failure and retained the committed snapshot. `npm run e2e` was skipped because Chromium is unavailable; no browser QA is claimed.
- [x] **Step 5: Re-read the spec and this plan against the final staged diff.** Confirmed the Home hierarchy, retained features/controls, documented responsive/theme assertions, unchanged version/dependencies/routes/persistence contracts, and preserved Project Rules/clarification work.
- [x] **Step 6: Finalize documentation, inspect the exact staged diff, commit, and push as explicitly requested.** Documentation remains aligned at 3.10.0; the approved polish and preserved Project Rules/clarification scope were reviewed, committed, and pushed only to `arena/76aaab25-unqstudio-cm`. Chromium/E2E remains `ENV-LIMITED`; no browser QA is claimed.

## Coverage audit

- Home primary action, secondary templates/import, Projects/Chats empty and populated states: Task 2 + Task 7.
- Shared tokens, solid accent, reduced effects, focus, motion, dialogs/sheets/toasts: Task 1 + Task 7.
- Chat composer capabilities, activity, verification, recovery, clarification, no-model route: Task 3 + Task 7.
- Workspace, Preview controls, mobile pane behavior, Code and history tools: Task 4 + Task 7.
- Settings, account, connectors, onboarding, vault, Project Settings: Task 5 + Task 7.
- Publish, share/SEO, Git, deploy, download, Supabase, command palette and overlays: Task 6 + Task 7.
- Documentation sync and version consistency: every task before commit, final audit in Task 7.
