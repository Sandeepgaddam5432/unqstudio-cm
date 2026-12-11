# UnQStudio Next-Level Static AI Coding Platform Blueprint

**Target Repo:** `Sandeepgaddam5432/unqstudio-cm` (Branch: `gemini` · Base Version: `v3.10.0`)  
**Architecture Invariant:** 100% static-first browser-native studio ($0 server cost, BYOK, IndexedDB VFS, `esbuild-wasm`, TypeScript Web Worker) — zero mandatory backend dependencies.

---

## 1. Strategic Architecture: Lovable + Cursor Power at $0 Server Cost

UnQStudio already ships a production browser-native foundation: `esbuild-wasm` compilation, an in-browser TypeScript diagnostic worker (`typecheckWorker.ts`), 300+ BYOK providers, IndexedDB VFS with gzipped checkpoints, a live secret-leak scanner, and a 12-tool agent runtime (`src/core/ai/tools.ts`).

To leapfrog into a Lovable.dev + Cursor-class static AI studio, upgrades follow four pillars:

1. **Activate 4 Already-Built Hidden Engines** — wire existing, unit-tested core modules (`npmSearch.ts`, `hunkDiff.ts`, `a11yChecks.ts`, `erd.ts`) directly into the UI and agent runtime.
2. **Expand Autonomous AI Agent Capabilities** — grow the agent from 12 to 23 typed tools across dependencies, accessibility/visual QA, secret scanning, Supabase schema migrations, symbol refactoring, checkpoints, and structured plan checklists.
3. **Zero-Token Direct Visual Editing** — let users edit text, spacing, colors, and component blocks directly in the live preview without spending LLM tokens.
4. **Mobile-First Resilience & Full-Stack Shipping** — crash/lock-proof resumable agent runs in IndexedDB, visual `.env` management, deploy rollback history, and offline PWA mode.

---

## 2. Tier 1 Quick Wins: 4 Ready-to-Wire Engines Already in the Repo

These four modules already exist, pass unit tests, and have zero production UI importers today. Wiring them unlocks immediate 10x product depth.

| Engine Module | Verified Exports | Planned UI Surface | Planned Agent Tool | User Impact |
| :--- | :--- | :--- | :--- | :--- |
| `src/core/runtime/npmSearch.ts` | `searchNpm`, `addDependency`, `removeDependency`, `esmWarmUrl`, `buildSearchUrl`, `parseSearchResponse` | `src/ui/code/PackageManager.tsx` (Code mode tab + Command Palette) | `search_npm`, `install_package`, `remove_package` | Terminal-free package search, version pick, `package.json` update, and `esm.sh` pre-warming. |
| `src/core/vfs/hunkDiff.ts` | `computeHunks`, `applyHunks`, `hunkPreview`, `Hunk` | `src/ui/code/DiffViewer.tsx` + `src/ui/chat/MessageView.tsx` | Used by approval tray & `patch_file` review | Cursor-style granular Accept / Reject per individual diff hunk instead of all-or-nothing file swaps. |
| `src/core/runtime/a11yChecks.ts` | `parseColor`, `luminance`, `contrastRatio`, `wcagLevel`, `isLargeText`, `touchTargetOk` | `src/ui/preview/A11yAudit.tsx` (badge in `PreviewToolbar.tsx`) | `audit_a11y` | Real-time WCAG AA/AAA contrast, 44×44 touch-target, heading, and overflow score with 1-click "Fix with AI". |
| `src/services/supabase/erd.ts` | `validateModel`, `topoOrder`, `generateSql`, `generateSeedSql`, `migrationPath`, `isDestructiveSql`, `SQL_TYPES` | `src/ui/publish/SchemaDesigner.tsx` (inside `PublishSheet` Supabase tab) | `inspect_schema`, `generate_migration` | Visual Postgres table/FK/RLS/Realtime designer exporting idempotent SQL migrations and seed scripts. |

### UI Wiring Specifications for Tier 1

- **Package Manager (`src/ui/code/PackageManager.tsx`):** Debounced registry search via `searchNpm(q)` showing package name, version, description, and homepage link. Clicking **Install** writes `/package.json` via `addDependency()`, warms `esmWarmUrl(name, version)` through `cdnCache.ts`, and triggers a live preview rebuild.
- **Per-Hunk Diff Review (`src/ui/code/DiffViewer.tsx`):** Compute hunks via `computeHunks(before, after, 2)`. Render each hunk with independent **Accept Hunk** / **Reject Hunk** buttons. Persist accepted indices in a `Set<number>` and materialize the merged file via `applyHunks(before, after, accepted)` inside a single VFS checkpoint.
- **Live A11y Audit Panel (`src/ui/preview/A11yAudit.tsx`):** Extend `bridgeScript.ts` to report computed text/background colors, interactive bounding boxes (`w`, `h`), missing accessible names, and horizontal overflow. Score elements with `contrastRatio()`, `wcagLevel()`, `isLargeText()`, and `touchTargetOk()`. Expose a **Fix with AI** action that formats failing nodes directly into a targeted Build prompt.
- **Visual Schema Designer (`src/ui/publish/SchemaDesigner.tsx`):** Interactive table/column editor restricted to `SQL_TYPES`, with toggles for Primary Key, Not Null, Unique, Foreign Key (`references`), Owner RLS (`rls: 'owner'`), and Realtime. Validate live via `validateModel()`, preview SQL via `generateSql()` and `generateSeedSql()`, and require explicit permission confirmation whenever `isDestructiveSql(sql)` returns `true`.

---

## 3. Autonomous AI Agent Capability Expansion

UnQStudio's provider-agnostic wire layer (`toolsForWire()` in `src/core/ai/tools.ts`) automatically serializes every `ToolSpec` to **OpenAI**, **Anthropic**, **Gemini**, **Ollama**, and universal **XML fallback**. Adding tools to `TOOL_SPECS` and `toolExecutors.ts` upgrades every supported model simultaneously.

### 3.1 Existing 12 Tools (Baseline)

`list_files`, `read_file`, `grep_search`, `find_symbols`, `patch_file`, `create_file`, `update_file`, `delete_file`, `verify_project`, `inspect_preview`, `ask_user`, `update_rules`.

### 3.2 11 New Frontier Agent Tools

| Tool Name | `readOnly` | Core Module Used | Parameters (JSON Schema Summary) | Safety Gate / Behavior |
| :--- | :--- | :--- | :--- | :--- |
| `search_npm` | `true` | `core/runtime/npmSearch.ts` | `{ query: string, size?: integer }` | Parallel-safe. Queries npm registry so the agent verifies real package names and latest versions before importing. |
| `install_package` | `false` | `core/runtime/npmSearch.ts` + VFS | `{ name: string, version?: string, dev?: boolean }` | Validates package regex, updates `/package.json`, warms `esm.sh`, respects `/package.json` lock. |
| `remove_package` | `false` | `core/runtime/npmSearch.ts` + VFS | `{ name: string }` | Removes from `dependencies`/`devDependencies` and checks imports via `grep_search`. |
| `audit_a11y` | `true` | `core/runtime/a11yChecks.ts` + preview bridge | `{ viewport?: 'desktop' \| 'mobile' \| 'both' }` | Returns failing WCAG contrast pairs, sub-44px touch targets, missing labels, and horizontal overflow metrics. |
| `inspect_viewport` | `true` | `ui/preview/bridge.ts` | `{ width: integer, height: integer, route?: string, screenshot?: boolean }` | Temporarily renders preview at requested dimensions (e.g., `390×844` or `1440×900`) and captures DOM/layout audit + optional vision screenshot. |
| `scan_secrets` | `true` | `core/security/leakScanner.ts` | `{ paths?: string[] }` | Runs `scanFiles()` across VFS; returns `LeakFinding[]` (`block` / `warn`) with masked previews and remediation steps. |
| `inspect_schema` | `true` | `services/supabase/migrations.ts` + VFS | `{}` | Parses `/supabase/migrations/*.sql` and returns existing tables, columns, foreign keys, and RLS policy coverage. |
| `generate_migration` | `false` | `services/supabase/erd.ts` | `{ name: string, model: SchemaModel, includeSeed?: boolean }` | Validates model via `validateModel()`, generates SQL via `generateSql()`, writes to `migrationPath()`, and blocks destructive SQL behind permission card. |
| `find_references` | `true` | `core/runtime/typecheckWorker.ts` | `{ path: string, symbol: string }` | Uses the in-browser TypeScript worker to locate all cross-file references before safe multi-file renames/refactors. |
| `create_checkpoint` | `false` | `core/vfs/vfs.ts` | `{ label: string }` | Saves a named VFS snapshot before risky multi-file edits so the agent (or user) can recover cleanly. |
| `rollback_checkpoint` | `false` | `core/vfs/vfs.ts` | `{ checkpointId?: string }` | Restores the latest or specified checkpoint if a refactor fails `verify_project` after max heal attempts. |
| `propose_plan` | `false` | `store/chat.ts` + Plan UI | `{ summary: string, steps: { id, title, files, action, risk? }[] }` | Renders an interactive, editable checklist in chat; pauses until user approves/edits steps to launch Build mode. |

### 3.3 Agent Execution & Orchestration Upgrades

1. **Structured Editable Plan Mode (`propose_plan`):**
   - Replaces raw markdown plans with a structured step list showing file impact badges (`create`, `patch`, `delete`), risk tags (e.g., schema change, dependency install), and individual step checkboxes.
   - Clicking **Approve & Build** injects only the checked steps as strict build constraints, preventing scope creep and cutting wasted tokens.
2. **Mobile-Safe Resumable Agent Runs (`src/core/ai/runState.ts`):**
   - Persists active run state (`projectId`, `messageId`, `stepIndex`, `toolResults`, `pendingCalls`, `checkpointBefore`) to IndexedDB after every tool boundary.
   - If a mobile browser suspends the tab or the screen locks mid-build, reopening the workspace offers a clean **Resume from step N** / **Rollback** banner instead of losing work.
3. **Dual-Viewport Vision Self-Critique:**
   - When a vision-capable model runs in Build mode with `visualVerify` enabled, automatically capture both `1440×900` (desktop) and `390×844` (mobile) screenshots through `inspect_viewport`, run a fixed anti-slop & layout rubric, and feed concrete visual defects into the existing bounded self-heal loop (max 3 rounds, no-progress hash guard).
4. **Specialist Agent Modes (Prompt & Tool Profiles):**
   - **Builder (Default):** Full 23-tool suite with `Edit → Typecheck → Build → A11y/Preview Audit → Fix` loop.
   - **Design Architect:** Enforces anti-slop craft rules (no eyebrow pill spam, no ghost double-borders, balanced display scale, WCAG AA contrast verification via `audit_a11y`).
   - **Debugger:** Read-heavy diagnostic focus (`verify_project`, `inspect_preview`, `find_references`, `grep_search`) before minimal surgical `patch_file` edits.
   - **Full-Stack Architect:** Prioritizes `inspect_schema`, `generate_migration`, `scan_secrets`, and Supabase auth/storage scaffolding.
5. **Granular Permission Gate (`src/store/permissions.ts`):**
   - Upgrades `store/prefs.ts` `gate()` with per-action trust policies (`Always allow`, `Ask once`, `Never`) for destructive deletes, `install_package`, destructive SQL (`isDestructiveSql`), and `.env` modifications.

---

## 4. Lovable-Level Visual Editing & Design Tools (Zero LLM Tokens)

### 4.1 Click-to-Edit Visual Property Panel
Upgrade existing `src/ui/preview/VisualInspector.tsx` so selecting any DOM node in Visual Edit mode opens a compact inspector popover supporting direct source patches without calling an AI model:
- **Inline Text Editing:** Double-click headings, buttons, or paragraphs in the preview to edit copy and patch the matching JSX text node via AST/line mapping.
- **Tailwind Token Controls:** Instant pickers for spacing (`p-*`, `gap-*`), typography (`text-*`, `font-*`), radius (`rounded-*`), and semantic color tokens (`bg-panel`, `bg-accent`, `text-fg-secondary`).
- **AI Hand-Off ("Edit this element"):** One button sends the exact selected component path, line range, and outer HTML into the chat composer as scoped context.

### 4.2 Curated Anti-Slop Component & Block Library (`src/core/components/blocks.ts`)
- Built-in browsable drawer of production-ready, accessible React + Tailwind blocks (Navigation, Hero, Pricing Grid, Auth Forms, KPI Stat Row, Data Table, Settings Layout, Empty States, Footers).
- Every block uses UnQStudio's semantic CSS token variables so inserted blocks immediately inherit the project's active theme and dark/light mode.
- One-click **Insert into project** creates or patches the target component and previews live.

### 4.3 Screenshot-to-Brand-Tokens Extractor
- Client-side `<canvas>` color quantization extracts dominant surface, ink, and accent colors from any uploaded screenshot or brand reference image.
- Computes WCAG-safe light/dark surface ladders (`a11yChecks.ts` contrast validation) and writes directly to the project's `index.css` via `ThemeStudio.tsx`.

---

## 5. Developer DX, Full-Stack & Distribution (100% Static)

### 5.1 Visual `.env` & Secrets Editor (`src/ui/project/EnvEditor.tsx`)
- Dedicated key-value UI inside `ProjectSettings.tsx` with masked values, `.env.example` auto-sync, and live inline badges powered by `scanFiles()` (`src/core/security/leakScanner.ts`).
- Automatically warns on `VITE_*` client-exposed secrets (`client-env-secret`), service-role JWTs (`supabase-service-role`), and high-entropy values (`shannonEntropy > 4.2`) before publish or ZIP export.

### 5.2 Deploy History & One-Click Rollback (`src/store/deployments.ts`)
- Persists every Cloudflare Pages / Netlify / Vercel / GitHub Pages deployment record (`deployId`, `provider`, `url`, `checkpointId`, `timestamp`, `fileCount`) in IndexedDB.
- Allows instant **Redeploy Checkpoint** rollback from `PublishSheet.tsx` if a live push introduces a regression.

### 5.3 Supabase Storage & Auth Scaffolds
- Extend `src/services/supabase/scaffold.ts` with browser-ready Storage upload hooks (`useStorageUpload` with bucket policy SQL + image transform helpers) and complete Auth flows (Magic Link, OAuth, protected route wrapper, profile trigger SQL).

### 5.4 Public / Unlisted Preview Share Links
- Optional zero-DB share flow: compress static build snapshot (or Gist/Cloudflare KV when bound via `functions/api/share.ts`) into a read-only shareable URL with optional passphrase encryption (reusing Web Crypto AES-GCM-256 from `src/core/ai/vault.ts`).

### 5.5 PWA + True Offline Studio Mode
- Add Web App Manifest + Service Worker precaching the app shell, `esbuild.wasm`, TypeScript worker assets, and `cdnCache.ts` npm modules.
- Enables mobile users to install UnQStudio on their home screen and edit, compile, and preview projects even on unstable mobile networks.

---

## 6. Phased Implementation Roadmap (Branch `gemini`)

| Sprint | Focus | Concrete Deliverables | Verification Gates |
| :--- | :--- | :--- | :--- |
| **Sprint 1** | **Activate 4 Hidden Gems + 4 Core Agent Tools** | Wire `PackageManager.tsx` (`npmSearch.ts`), per-hunk `DiffViewer.tsx` (`hunkDiff.ts`), `A11yAudit.tsx` (`a11yChecks.ts`), and `SchemaDesigner.tsx` (`erd.ts`). Add `search_npm`, `install_package`, `audit_a11y`, `scan_secrets`, `create_checkpoint` to `tools.ts` & `toolExecutors.ts`. | `verify:docs`, `tsc --noEmit`, `eslint src`, Vitest unit tests for every new tool + UI component, `vite build`. |
| **Sprint 2** | **Autonomous Agent Brain & Mobile Resilience** | Implement structured `propose_plan` checklist UI, IndexedDB resumable runs (`runState.ts`), `find_references`, `rollback_checkpoint`, `inspect_viewport`, and granular `permissions.ts` cards. | Scripted 4-protocol wire tests (OpenAI, Anthropic, Gemini, Ollama + XML fallback), crash-resume unit tests, full regression suite. |
| **Sprint 3** | **Zero-Token Visual Editing & Design System** | Upgrade `VisualInspector.tsx` with direct inline text/Tailwind patching, ship curated `blocks.ts` component drawer, and add client-side Screenshot-to-Tokens extractor in `ThemeStudio.tsx`. | AST/patch round-trip tests, contrast verification tests, responsive mobile/desktop checks. |
| **Sprint 4** | **Full-Stack DX, Deploy History & Offline PWA** | Build `EnvEditor.tsx` with live `leakScanner.ts` badges, `deployments.ts` rollback history, Supabase Storage/Auth scaffolds, encrypted share links, and PWA Service Worker. | Leak-gate publish tests, offline cache verification, full `verify:docs` + `tsc` + `eslint` + `vitest` + `vite build`. |

---

## 7. Governance & Quality Invariants (`AGENTS.md` Compliance)

Every sprint commit on `gemini` must preserve these non-negotiable rules:

1. **Zero-Exception Doc-Sync:** Any code change under `src/`, `functions/`, or `scripts/` must update the relevant topical doc (`DOCS/03`, `DOCS/04`, `DOCS/07`, `DOCS/10`), `DOCS/06-CHANGELOG-AND-ADRS.md`, `CHANGELOG.md`, `HANDOFF.md`, `PROGRESS.md`, and regenerate `DOCS/02-CODEBASE-MAP.md` via `npm run docs:map`.
2. **Track-A Static Purity:** Never introduce mandatory server dependencies; any optional Cloudflare Function must degrade cleanly when unbound.
3. **Zero Visual-Contract Regressions:** Maintain solid semantic `bg-accent` primary CTAs, accessible keyboard roving focus, reduced-motion safety, and passing scores on all existing 62 test suites before adding new tests.
4. **Honest Gate Reporting:** Never claim a gate or live LLM/browser check passed unless actually executed in the current environment; tag unavailable browser/API checks honestly as `ENV-LIMITED`.
