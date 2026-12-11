# 10 · 100x Master Roadmap — 41 capabilities, upgraded to frontier spec (v3.7.0)

> **v3.7.0 update (Milestone B):** statuses for #0, #1, #2, #4, #9, #16 re-audited against unit tests + the 206-check Chromium e2e; see each row.
>
> **Unversioned Milestone C handoff continuation:** immediate #3 Project Brain context, #6 `ask_user` card and #7 persistent-rules work is wired and unit-tested; see the newer status notes below. No release version is reserved, and the wider roadmap remains a proposal.
>
> **Status basis.** Every status below was audited against the code at commit `05ea311` (v3.6.0) — import graph (`grep` for production importers, tests excluded), unit-test/e2e coverage, and a real baseline run of the gates (`verify:docs` ✓ · `tsc` ✓ · `eslint` ✓ · vitest **53 files / 655 tests** ✓ · `vite build` ✓ with main chunk `index-*.js` **616.16 kB** and **no `typecheckWorker` chunk emitted**). Per `AGENTS.md` (Anti-Hallucination Rule) a capability is `VERIFIED` only with a passing automated test **and** observed runtime behaviour; otherwise `PARTIAL`, `MISSING`, `ENV-LIMITED` (needs external credentials/bindings) or `TRACK-B` (needs a server-side runtime that Track A deliberately does not ship). This file is the owner's 41-capability "100x Product Review" plan, *upgraded* to concrete engineering specs. Statuses are updated by every milestone; the tally in §6 is generated from the matrix and must be re-checked whenever a status changes.
>
> Related: `DOCS/08` (honest audit + per-phase tables), `DOCS/01` (layers/ports), `DOCS/03` (AI engine), `DOCS/09` (UI/UX spec).

## 1 · North Star & dual-track architecture
**North Star:** an AI engineer that can *change, check, see, and ship* a full-stack app from a browser tab — with a verifiable receipt for every claim it makes — at **$0 server cost**, with the user's own keys and the user's own data.

| | **Track A — Static-first + Cloudflare edge** (default, shipped) | **Track B — Pluggable Pro / hybrid runtime** (future, optional) |
|---|---|---|
| Hosting | 100 % static SPA in `dist/` on Cloudflare Pages; optional `functions/` (Web APIs only, zero Node deps) that degrade gracefully when unbound | Same SPA + a remote/embedded runtime attached through the ports |
| State | IndexedDB VFS, gzip checkpoints, local vault; optional Supabase (user's project) | Server workspace snapshots, queues, billing ledger |
| Compute | `esbuild-wasm` + (planned) TypeScript Web Worker, opaque-origin sandboxed iframe | WebContainers / isolated containers with CPU/RAM/time/egress caps, cron/queues, Yjs relay |
| Covers | ≈ 85 % of the 41 capabilities (37 of 41 are Track A in the matrix) | #21 containers, #22 server runtime, #30 pinned comments, #31 co-editing (+ the hosted halves of #34/#35) |
| Contract | `IRuntimeEngine`, `IStorageAdapter`, `IAuthProvider` (`src/core/runtime/types.ts`, `src/core/vfs/types.ts`, `src/core/auth/types.ts`) | Implements the **same** ports; absence must never break Track A (feature-detect, hide the UI, never throw) |

**Invariant:** Track B code may only be *added behind a port*. A static build with no adapters must remain fully functional, and every Track-B-only capability is listed `TRACK-B` (never `VERIFIED`) until an adapter and a test exist.

## 2 · P0 reliability unblocker (#0) — zero-failure streaming & resumable write engine
**Problem.** `"Stopped before the file was finished – nothing was written / request timed out"` — a model stream stalls or is cut at the provider's output cap mid-file, and the whole file is discarded.

**Spec** (core: `src/core/ai/resilientStream.ts`, consumed by `src/core/ai/orchestrator.ts` and `src/store/chat.ts`):
1. **Stall watchdog** — per-chunk idle timer (adaptive: first-token budget ≫ inter-token budget); on expiry abort the fetch via `AbortController` and treat the partial text as a *truncation*, not an error.
2. **Tail-context auto-continuation** — re-issue the request with the already-produced prefix as an assistant turn plus a "continue exactly where you stopped" instruction, carrying the last N characters of the open file as the overlap anchor. Bounded continuations (default 3) with exponential back-off.
3. **Overlap-dedup stitching** — find the longest suffix(prefix)/prefix(continuation) overlap (exact, then whitespace-normalised) and drop it; refuse to stitch when no overlap is found and surface a `RecoveryCard` instead of silently corrupting the file.
4. **Patch-first discipline** — prompts steer the model to `<patch>` hunks for existing files and to files < ~300 lines for new ones, shrinking the blast radius of a cut stream.
5. **Partial salvage** — a file tag that never closed is written only after a syntax sanity check (balanced braces / esbuild transform) *or* shown as a `RecoveryCard` with *Continue · Keep partial · Discard*; nothing is lost without the user's decision.
6. **Acceptance:** with a fake stream that stalls at 40/70/95 % of a file, the final file equals the full reference byte-for-byte for ≥ 95 % of seeded cases; no case writes a half-file silently; the UI shows `Writing /path · N lines` progress throughout.

**Status:** **VERIFIED** (v3.7.0). Core logic: unit tests since v3.4.0. UI: `src/ui/chat/recovery.test.tsx` (exact saved/total, interrupted path + streamed lines, Resume/Retry → `useChat.recover`, live status line) plus Chromium checks in `scripts/e2e.mjs` (seeded interrupted turn: zero horizontal overflow @1440×900 and @390×844, Resume/Retry visible, enabled, accessible and clickable). Caveat kept: never tested against a real LLM — stitching only dedupes exact/prefix overlaps; models may still paraphrase on resume.

## 3 · Top 5 game changers — strict execution order
1. **Agentic tool & verify loop** — `Edit → Typecheck → Build → Test/Inspect → Fix`, provider-native parallel tool calls, bounded budgets, one-click whole-turn undo. (#1, #4, #9)
2. **Browser auto-verify** — deterministic DOM/layout health audit + console/network telemetry + vision screenshot self-critique → honest `✓ Verified` receipt. (#2, #20, #38)
3. **Deep project brain** — AST symbols + `export *` + reverse `usedBy` + BM25 + grep + living `/.unq/rules.md`. (#3, #7)
4. **Precision safety net** — pre-run checkpoints, per-hunk diff, live secret-leak scanner, inline permission cards, `ask_user`. (#6, #10, #12, #39, #40)
5. **Instant distribution & full-stack** — one-click deploy + history/rollback + password-gated share links + visual Supabase ERD/Auth/Storage. (#24–#28, #32, #33)

Rationale for the order: 1 produces trustworthy edits, 2 proves them, 3 lets the agent find the right code on large repos, 4 makes autonomy safe enough to leave running, 5 turns the verified result into a URL.

## 4 · Complete 41-capability upgraded master matrix
Legend — **Priority** P0/P1/P2 · **Effort** S/M/L/XL · **Track** A/B · **Status** `VERIFIED | PARTIAL | MISSING | ENV-LIMITED | TRACK-B`. *Basic goal* = the owner's original line; *Upgrade* = the frontier-grade design. "Code paths" lists existing files (✓) and planned files (→). Every status is as of v3.6.0 unless the *Changelog* in `DOCS/06` says otherwise.

### 4.1 Summary table
| ID | Category | Pri | Effort | Track | Capability | Status | Primary code paths |
|---|---|---|---|---|---|---|---|
| 1 | Agent & AI | P0 | XL | A | Agentic tool loop | PARTIAL | ✓ `core/ai/agentLoop.ts` (`runToolLoop`) `core/ai/tools.ts` `core/ai/toolExecutors.ts` `core/ai/stream.ts` `store/autoVerify.ts` |
| 2 | Agent & AI | P0 | L | A | Browser auto-verify | PARTIAL | ✓ `core/runtime/previewAudit.ts` `core/runtime/bridgeScript.ts` `core/ai/verifyLoop.ts` `ui/chat/VerifyReceiptBadge.tsx` `ui/preview/bridge.ts` `store/previewPorts.ts` `store/autoVerify.ts` |
| 3 | Agent & AI | P0 | L | A | Repo-wide context index | PARTIAL | ✓ `core/ai/repoMap.ts` `core/ai/projectBrain.ts` `core/ai/prompts.ts` |
| 4 | Agent & AI | P0 | M | A | Self-healing build loop | PARTIAL | ✓ `core/ai/selfHeal.ts` `core/runtime/typecheck.ts` `core/runtime/tsCheck.ts` `core/runtime/typecheckWorker.ts` `store/autoVerify.ts` |
| 5 | Agent & AI | P1 | M | A | Plan mode + approval | PARTIAL | ✓ `store/settings.ts` (`AIMode`) `ui/chat/MessageView.tsx` |
| 6 | Agent & AI | P1 | S | A | Mid-run clarifying questions | PARTIAL | ✓ `ui/chat/ClarificationCard.tsx` `store/chat.ts` `core/ai/toolExecutors.ts` |
| 7 | Agent & AI | P1 | M | A | Persistent project memory | PARTIAL | ✓ `core/ai/projectRules.ts` `core/ai/toolExecutors.ts` `ui/project/ProjectSettings.tsx` `store/chat.ts` |
| 8 | Agent & AI | P2 | L | A | Background runs + resume | MISSING | → `core/ai/runState.ts` |
| 9 | Agent & AI | P2 | M | A | BYO key + smart model routing | PARTIAL | ✓ `store/aiConfig.ts` (`utilityConfig`) `store/settings.ts` `core/ai/vault.ts` `core/ai/providers.ts` `ui/SettingsDrawer.tsx` |
| 10 | Editor & DX | P0 | M | A | Checkpoints + version history | VERIFIED | ✓ `core/vfs/vfs.ts` `core/vfs/compress.ts` `ui/workspace/HistoryPanel.tsx` `ui/chat/VersionCard.tsx` |
| 11 | Editor & DX | P0 | S | A | Env vars & secrets editor | MISSING | → `ui/project/EnvEditor.tsx` |
| 12 | Editor & DX | P1 | L | A | Multi-file tabs + per-hunk diff | PARTIAL | ✓ `ui/code/EditorPane.tsx` `ui/code/DiffViewer.tsx` `core/vfs/hunkDiff.ts` |
| 13 | Editor & DX | P1 | S | A | Command palette | VERIFIED | ✓ `ui/CommandPalette.tsx` `ui/commandsExtra.tsx` |
| 14 | Editor & DX | P1 | M | A | Project-wide search & replace | VERIFIED | ✓ `ui/code/SearchPanel.tsx` `core/vfs/vfs.ts` (`replaceAll`) |
| 15 | Editor & DX | P1 | M | A | npm package search + install UI | PARTIAL | ✓ `core/runtime/npmSearch.ts` · → `ui/code/PackageManager.tsx` |
| 16 | Editor & DX | P2 | M | A | Inline diagnostics + quick fix | VERIFIED | ✓ `ui/code/tsDiagnostics.ts` `ui/code/CodeEditor.tsx` `core/runtime/typecheck.ts` `core/runtime/typecheckWorker.ts` |
| 17 | Editor & DX | P2 | S | A | Asset upload / drag & drop | PARTIAL | ✓ `ui/code/FileTree.tsx` (binary base64 write) |
| 18 | Runtime & Preview | P0 | M | A | Reliable compile runtime + logs + recovery | PARTIAL | ✓ `core/runtime/esbuildEngine.ts` `core/runtime/compile.ts` `ui/preview/useLiveBuild.ts` |
| 19 | Runtime & Preview | P0 | L | A | Workspace persistence | PARTIAL | ✓ `core/vfs/idbAdapter.ts` `core/runtime/cdnCache.ts` `core/auth/githubGistSync.ts` `core/auth/googleDriveSync.ts` |
| 20 | Runtime & Preview | P1 | M | A | Preview console & network panel | VERIFIED | ✓ `ui/preview/Preview.tsx` `store/preview.ts` `core/runtime/previewAudit.ts` |
| 21 | Runtime & Preview | P1 | XL | B | Sandboxed containers + limits | TRACK-B | ✓ Track-A iframe sandbox `ui/preview/Preview.tsx` · port `core/runtime/types.ts` |
| 22 | Runtime & Preview | P1 | XL | B | Server-side runtime | TRACK-B | → `functions/` scaffolds · Track-B adapter |
| 23 | Runtime & Preview | P2 | M | A | Multi-target previews | PARTIAL | ✓ `ui/preview/PreviewToolbar.tsx` `ui/preview/Preview.tsx` |
| 24 | Full-stack | P0 | L | A | One-click Supabase + visual schema designer | PARTIAL | ✓ `services/supabase/erd.ts` `ui/publish/SupabaseFullstack.tsx` · → `ui/publish/SchemaDesigner.tsx` |
| 25 | Full-stack | P1 | M | A | Migration runner + seed data | PARTIAL | ✓ `services/supabase/migrations.ts` `services/supabase/erd.ts` |
| 26 | Full-stack | P1 | M | A | Auth scaffolding | PARTIAL | ✓ `services/supabase/scaffold.ts` (`useSession`) |
| 27 | Full-stack | P2 | M | A | Storage + image transforms | MISSING | → `services/supabase/scaffolds.ts` |
| 28 | Collaboration | P0 | S | A | Public/unlisted share link | MISSING | → `functions/api/share.ts` `core/deploy/share.ts` |
| 29 | Collaboration | P1 | M | A | Templates gallery + remix | VERIFIED | ✓ `src/templates/*` `ui/home/TemplateCard.tsx` `ui/home/templatePreview.ts` `core/plugins.ts` |
| 30 | Collaboration | P2 | L | B | Comments on live preview elements | TRACK-B | — |
| 31 | Collaboration | P2 | XL | B | Real-time co-editing + cursors | TRACK-B | — |
| 32 | Deploy & Ops | P0 | L | A | One-click deploy + domain + SSL + rollback | PARTIAL | ✓ `core/deploy/hosts.ts` `core/deploy/github.ts` `ui/publish/DeployTab.tsx` · → `store/deployments.ts` |
| 33 | Deploy & Ops | P1 | M | A | Environment per stage | MISSING | — |
| 34 | Deploy & Ops | P1 | L | A | Logs, error tracking, uptime | PARTIAL | ✓ `core/diagnostics.ts` `ui/settings/DebugTab.tsx` |
| 35 | Deploy & Ops | P2 | L | A | Analytics + billing primitives | MISSING | — |
| 36 | Design & Theme | P1 | M | A | Theme studio | PARTIAL | ✓ `ui/theme/ThemeStudio.tsx` `core/runtime/theme.ts` |
| 37 | Design & Theme | P1 | M | A | Component library browser | MISSING | → `core/components/blocks.ts` |
| 38 | Design & Theme | P1 | M | A | Responsive + a11y checker | PARTIAL | ✓ `core/runtime/a11yChecks.ts` · → `ui/preview/A11yAudit.tsx` |
| 39 | Trust & Safety | P0 | L | A | Permission prompts | PARTIAL | ✓ `store/prefs.ts` (`gate()`) · → `store/permissions.ts` |
| 40 | Trust & Safety | P0 | M | A | Secrets vault + leak detection | PARTIAL | ✓ `core/ai/vault.ts` `core/security/leakScanner.ts` |
| 41 | Trust & Safety | P2 | M | A | Audit log + quotas | MISSING | → `store/insights.ts` |

### 4.2 Upgraded specifications (design · failure modes/security · acceptance · honest gap)

#### Agent & AI
**#1 Agentic tool loop** — *Basic:* files + typecheck/build + preview inspect in one loop.
- *Design:* a `ToolSpec` registry (`tools.ts`: `list_files, read_file{startLine,endLine}, grep_search, find_symbols, patch_file, create_file, update_file, delete_file, verify_project, inspect_preview, ask_user, update_rules`) serialised per wire (`toolsForWire(kind)` → OpenAI `tools[]`, Anthropic `tools[]`, Gemini `functionDeclarations`, Ollama `tools[]`). A `NativeToolCallAccumulator` reassembles streamed argument deltas; `partitionCalls` runs read-only calls in parallel and mutating calls sequentially. On `isToolUnsupportedError` (HTTP 400/422 mentioning tools) the turn silently falls back to XML tags (`parseXmlToolCalls`). Budgets: max steps (1–5), max tokens, wall-clock; abort propagates to every in-flight tool; the whole turn is one checkpoint pair so *Undo turn* is a single restore.
- *Failure/security:* schema-validate every argument (`validateToolArgs`); path-normalise to the VFS root; locked files are never written; mutating tools pass the permission gate (#39).
- *Acceptance:* a scripted 4-protocol fake server returns parallel `read_file`+`grep_search`, then `patch_file`; the turn finishes in ≤ budget steps, XML fallback produces identical file results.
- *Status (v3.10.0 handoff continuation):* native calls are on all four wires with XML fallback and the executor loop runs from `store/autoVerify.ts`. The chat now injects the awaited `ask_user` callback; `update_rules` writes the VFS rules file through lock-aware `applyOp`. Tests cover protocol fixtures, executor behavior and clarification state/card. Still **PARTIAL**: no live-provider run, and the existing permission-gate gap for build/tools remains.

**#2 Browser auto-verify** — *Basic:* screenshot + console + network + layout.
- *Design (two tiers):* **Tier 1 (all models, zero cost)** — `BRIDGE_SCRIPT` `audit:run` → `audit:result` collects blank-root detection, horizontal overflow, broken `<img>`, failed `fetch`/XHR (status, timing), uncaught errors for a 10 s window after render. **Tier 2 (models with `vision: true`)** — `screenshot` PNG downscaled to ≤ 1024 px, sent with a fixed critique rubric; result folded into the receipt. `verifyLoop.ts` aggregates into `VerifyReceipt { buildMs, tsErrors, consoleErrors, networkErrors, dom, visual }` rendered as an expandable `✓ Verified / Needs attention / Unverified` badge that never says "verified" for a row that was skipped.
- *Failure/security:* screenshots stay local unless a vision model is explicitly chosen; the audit is read-only DOM inspection inside the opaque-origin iframe.
- *Acceptance:* a seeded blank-screen app yields `Needs attention` with a DOM reason; a healthy app yields `Verified` with every row populated.
- *Status (v3.7.0):* bridge `network` + `audit:run/audit:result` + `screenshot` round-trip **VERIFIED in Chromium** (`scripts/e2e.mjs`); `✓ Verified` receipt badge persisted on `ChatMessage.receipt` **VERIFIED** (unit + Chromium @1440/@390 zero-overflow). Auto-run after a Build turn is wired (`autoVerify.ts`, bounded window, instant trigger on first error, fast settle) but **not observed end-to-end with a real model**; the `Visual` row records capability only (`skipped` / `unsupported`) — screenshots are attached to vision models by `inspect_preview`, nothing judges them automatically. **PARTIAL**.

**#3 Repo-wide context index** — *Basic:* grep + AST + BM25/embeddings.
- *Design:* incremental, content-hash-cached **Project Brain**: per file → exports/props/store slices/imports (today regex-grade `repoMap.ts`; target TypeScript AST in the worker), `export *` resolution, reverse `usedBy` graph, regex grep, and a client-side **BM25** over path + symbols + content with a token-budgeted selector replacing the regex pick in `buildProjectContext`. Cache key `sha1(content)` in IndexedDB; rebuild only changed files. No embeddings (would need a model/network); BM25 is zero-cost and deterministic.
- *Acceptance:* on a 200-file fixture, the query "checkout total" ranks the right files top-3 within a 28 k-char budget; re-index after a 1-file edit < 50 ms.
- *Status (unversioned Milestone C handoff tranche):* `buildProjectContext` now calls the local BM25 ranker for each request, prioritizes relevant files within the existing budget, and adds a compact top-files/exports/importers hint. `.env*`, `/.unq/rules.md` and standard skipped files are excluded from ranking/full-file text, even if pinned or mentioned. **PARTIAL:** no content-hash cache/worker, and the 200-file/28k latency acceptance remains unverified.

**#4 Self-healing build loop** — *Basic:* `tsc`/esbuild/runtime → auto-fix.
- *Design:* unify esbuild errors + Worker TypeScript diagnostics (`typecheckProject`) + 10 s runtime errors into one `Issue[]`; each round hashes `(file, code, message)` into a **no-progress signature** — identical signature twice stops the loop; max 3 rounds; heal turns collapse into one expandable group; one click undoes the series.
- *Acceptance:* a seeded type error is fixed in ≤ 2 rounds; an unfixable error stops after the signature repeats with a clear message.
- *Status (v3.7.0):* `selfHeal.ts` VERIFIED for build + console errors; the real TypeScript worker is now called by `verify_project`, the verify loop (`autoVerify.ts`) and CodeMirror. The Edit→Typecheck→Build→Inspect→Fix loop is wired but **unobserved against a live LLM** → **PARTIAL**.

**#5 Plan mode + approval** — *Basic:* plan first, then execute.
- *Design:* `plan` mode returns a structured blueprint (steps, file-impact badges create/modify/delete, risk flags, estimated tokens) rendered as an editable checklist; **Approve & Execute** switches to `build` with the approved steps injected as constraints.
- *Gap:* `AIMode = 'build'|'plan'|'ask'` exists and per-op *Apply / Apply all* approval exists in `MessageView.tsx`; the structured blueprint card and editable checklist are **MISSING**.

**#6 Mid-run clarifying questions** — *Basic:* ask the user mid-task.
- *Design:* `ask_user{question,options[],allowCustom}` pauses `runToolLoop` after the model stream closes, renders the inline clarification card, and appends the selected/custom answer as a tool result before the loop resumes. Skip returns an explicit no-answer/default instruction; Stop/abort resolves the pending promise and cleans up the listener. The prompt state is in-memory only; reload/resume and automatic timeout are not claimed.
- *Status (unversioned Milestone C handoff tranche):* `ClarificationCard` + `ChatState` + `ToolExecDeps.onAskUser` are wired and unit-tested (option, custom, Skip-capable card, awaited promise, abort). **PARTIAL:** no browser E2E or live-provider observation yet.

**#7 Persistent project memory** — *Basic:* `/.unq/rules.md`.
- *Design:* real VFS file, bidirectionally tied to Project Settings → Project Knowledge, auto-injected every turn (8,000-character cap, immediately after project/user context), agent-writable through `update_rules` with before/after diff recorded in the Timeline; checkpointed.
- *Status (unversioned Milestone C handoff tranche):* `/.unq/rules.md` is canonical when present, with `ProjectMeta.knowledge` fallback for legacy projects. Settings edits and `update_rules` write the VFS file; `update_rules` is bounded, sectioned, case-insensitively deduplicated, lock-aware and records op details/checkpoint. **PARTIAL:** no browser E2E or live-provider verification; richer preference-level memory remains outside this tranche.

**#8 Background runs + resume** — *Basic:* survive reloads.
- *Design:* an IndexedDB run state-machine `{runId, plan, stepIdx, partialOps, messages, budgets}` flushed per step; on boot a banner offers *Resume / Discard*. Resumption re-uses #0 continuation for a half-streamed file.
- *Gap:* nothing persisted beyond messages. **MISSING**.

**#9 BYO key + smart model routing** — *Basic:* choose models per task.
- *Design:* `fast` vs `flagship` model slots per workspace; a router sends read/grep/classify/enhance/inline edits to `fast`, Build/Plan/hard fixes to `flagship`; falls back to the active model when unset.
- *Status (v3.7.0):* BYOK for 300+ providers over 4 wire protocols + AES-GCM vault VERIFIED; `utilityConfig()` (Settings → Chat & Editor → Fast / Utility model, `SelectSheet`) routes the prompt enhancer and inline ⌘K edit, falling back to the active model — **VERIFIED by unit tests** (`utilityConfig.test.ts`), no Chromium check of the selector and builds always use the flagship model → **PARTIAL**.

#### Editor & DX
**#10 Checkpoints + version history** — gzip-compressed linear timeline, automatic pre-turn snapshots, manual bookmarks, fork-from-checkpoint, diff, restore (`HistoryPanel.tsx`, `VersionCard.tsx`, `vfs.ts`, `compress.ts`). Unit-tested (6 test files reference it) + 4 e2e checks. **VERIFIED** for the basic goal; *deploy-linked rollback* belongs to #32 and is MISSING.

**#11 Env vars & secrets editor** — *Design:* masked key/value table, `dev|staging|prod` profiles stored as `/.env`, `/.env.staging`, `/.env.production`; `VITE_*` keys flagged "shipped to the browser", live preview injection, real-time leak classification via #40; never included in ZIP/Git/share unless the user ticks it. *Gap:* no editor exists. **MISSING**.

**#12 Multi-file tabs + per-hunk diff** — *Design:* `computeHunks` → per-hunk Accept/Reject → `applyHunks` writes one checkpoint; shown in `DiffViewer` and in the Changes cards of `ActivityInspector`. *Gap:* tabs/DiffViewer exist; `hunkDiff.ts` VERIFIED in unit tests but **no UI imports it**. **PARTIAL**.

**#13 Command palette** — `Cmd/Ctrl+K` fuzzy launcher (`CommandPalette.tsx`, `commandsExtra.tsx`; 1 unit-test file, 5 e2e references). **VERIFIED** for its current sources: navigation, settings, theme switching, undo/redo/checkpoint/publish, open-file, new-project-from-template. Symbols, models, AI modes and deploy targets are *not* palette sources yet (upgrade items).

**#14 Project-wide search & replace** — regex/case/word, lock-safe `vfs.replaceAll` returning skipped-locked paths (`SearchPanel.tsx`; 2 unit-test files). **VERIFIED (unit)**; live replace-preview diff and an auto-checkpoint are not asserted by any test — treat as upgrade items.

**#15 npm package search + install UI** — *Design:* debounced `registry.npmjs.org/-/v1/search`, version picker, `addDependency/removeDependency` on `/package.json`, `esm.sh` pre-warm into the CDN cache, triggers rebuild. *Gap:* `npmSearch.ts` helpers VERIFIED; **no PackageManager UI**. **PARTIAL**.

**#16 Inline diagnostics + quick fix** — *Shipped (v3.7.0):* worker TS diagnostics → native CodeMirror 6 `StateField` + `Decoration.mark` wavy underline + gutter dot + `hoverTooltip` (`TS<code>: message`) — no `@codemirror/lint` dependency to keep the bundle minimal — 600 ms debounce with stale-result cancellation, `data-ts-diagnostics` bar with a **Fix with AI** pill that queues `file:line:col — TS<code>: message` + ±3 lines into the chat. **VERIFIED**: unit tests (`tsDiagnostics.test.ts`) + Chromium (real `typecheckWorker-*.js` Worker, TS2322 squiggle, tooltip, pill → "Sent to chat").

**#17 Asset upload / drag & drop** — `FileTree.tsx` already writes dropped binary files with `encoding: 'base64'` (`isBinaryPath`). *Gap:* no thumbnail, no copy-path button, no tests. **PARTIAL**.

#### Runtime & Preview
**#18 Reliable compile runtime** — `esbuildEngine.ts` (esbuild-wasm worker) + `useLiveBuild.ts`; e2e compiles real templates. *Gap:* auto-reinit-after-crash, structured log schema and the < 300 ms hot-rebuild budget are **unmeasured**. **PARTIAL**.

**#19 Workspace persistence** — IndexedDB VFS (`idbAdapter.ts`) + persistent esm.sh module cache (`cdnCache.ts`) are VERIFIED. Optional cloud sync (`githubGistSync.ts`, `googleDriveSync.ts`) needs OAuth credentials → **ENV-LIMITED for that sub-feature**; Track B server snapshots absent. Overall **PARTIAL**.

**#20 Preview console & network panel** — bridge `console`/`error`/`resource-error`/`network` → `store/preview.ts` → drawer in `Preview.tsx` (6 unit-test files, 9 e2e references). **VERIFIED** for the user-facing panel; feeding the same stream to the agent is part of #2.

**#21 Sandboxed containers + limits** — Track A: opaque-origin iframe (`sandbox="allow-scripts allow-forms allow-modals allow-popups allow-pointer-lock"`, no `allow-same-origin`). Track B: `IRuntimeEngine` adapter for WebContainers / E2B / Cloudflare Containers with CPU/RAM/time/egress caps and a kill switch. No adapter exists → **TRACK-B**.

**#22 Server-side runtime** — Track A: Pages Functions + Supabase Edge Functions + `pg_cron` SQL scaffolds the user deploys themselves; Track B: managed workers/queues. Nothing generated today → **TRACK-B**.

**#23 Multi-target previews** — desktop/tablet/mobile/custom W×H, route bar, new tab, fullscreen exist (`PreviewToolbar.tsx`; **no unit/e2e coverage found**). Rotate, zoom, standalone share URL missing. **PARTIAL**.

#### Full-stack
**#24 One-click Supabase + visual schema designer** — *Design:* interactive ERD (tables, SQL types, PK/FK, NOT NULL, unique, owner-RLS and Realtime toggles) → FK-ordered SQL (`erd.ts`). *Gap:* generator VERIFIED; `SupabaseFullstack.tsx` offers the earlier single-table flow; **no visual designer**. **PARTIAL**.

**#25 Migration runner + seed data** — `runSql` (Supabase Management API, SQL-Editor fallback, `migrations.ts`, 1 test file) and deterministic seed SQL + FK-ordered migration generation (`erd.ts`) exist. **`isDestructiveSql` does not exist yet** (grep-verified at `05ea311`) — the destructive-SQL guard, versioned `/supabase/migrations/*.sql` writer and permission-card gating are MISSING. **PARTIAL**.

**#26 Auth scaffolding** — generated `useSession` (`services/supabase/scaffold.ts`) exists; no Auth UI/route guard/role helpers scaffold. **PARTIAL**.

**#27 Storage + image transforms** — bucket policy SQL + typed upload/signed-URL/transform helpers. Nothing exists. **MISSING**.

#### Collaboration
**#28 Public/unlisted share link** — `functions/api/share.ts` (KV/R2, size cap, SHA-256 password gate, expiry, sandboxed viewer; unbound → HTTP 501) **plus** a zero-backend *portable single-file HTML snapshot*. Neither exists. **MISSING** (the KV/R2 half will be `ENV-LIMITED` when built).

**#29 Templates gallery + remix** — 10 template modules (`src/templates/*`), live-compiled miniature previews (`templatePreview.ts`, `TemplateCard.tsx`), plugin template registry (`core/plugins.ts`); 3 unit-test files + 8 e2e references. **VERIFIED**.

**#30 Comments on preview elements** — pinned DOM-selector annotations dispatching targeted edits; needs shared state → **TRACK-B**.

**#31 Real-time co-editing** — Yjs CRDT over WebRTC/relay with checkpoints as merge anchors → **TRACK-B**.

#### Deploy & Ops
**#32 One-click deploy + domain + SSL + rollback** — Netlify/Vercel/Cloudflare direct deploy (`hosts.ts`, mocked-fetch unit tests only; real deploys need the user's tokens) and GitHub Pages workflow (`github.ts`). *Gap:* no persisted deployment history, no checkpoint-linked rollback, no domain/SSL checklist. **PARTIAL**.

**#33 Environment per stage** — stage-scoped env profiles + target mapping + badge. **MISSING**.

**#34 Logs, error tracking, uptime** — Track A local diagnostics bundle (`diagnostics.ts`, `DebugTab.tsx`). Edge ingestion/uptime = Track B. **PARTIAL**.

**#35 Analytics + billing primitives** — local usage/cost telemetry; Stripe checkout/webhook scaffolds. Stripe appears only as a connector brand/template string. **MISSING**.

#### Design & Theme
**#36 Theme studio** — token editor with font search, plugin themes and live preview bridge (`ThemeStudio.tsx`, `theme.ts`); **no tests**. **PARTIAL**.

**#37 Component library browser** — curated React + Tailwind v4 blocks with live preview + checkpointed insert. **MISSING**.

**#38 Responsive + a11y checker** — in-iframe collector (`a11y:run`), WCAG contrast (`a11yChecks.ts` math VERIFIED), label/alt, 44 px targets, multi-width overflow, "Fix all with AI". Only the math exists. **PARTIAL**.

#### Trust & Safety
**#39 Permission prompts** — unified policy engine + inline Approval Cards. Today `gate()` (`store/prefs.ts`) enforces only `projectEdits` and `publishing` through toast / `window.confirm`; `build` and `connectors` are stored, not enforced; no destructive-action gating. **PARTIAL**.

**#40 Secrets vault + leak detection** — PBKDF2→AES-GCM-256 vault is VERIFIED (`vault.ts`, tests); `leakScanner.ts` (regex + entropy, `publishBlockers`) is unit-tested but **called from nowhere** — no preview/Git/deploy blocking. **PARTIAL**.

**#41 Audit log + quotas** — filterable local action log and soft token/run caps. **MISSING**.

## 5 · Agent needs & engineering self-critique
What an AI agent needs to behave like an engineer, and whether UnQStudio gives it that **today**. Update the row (and §6) whenever a need closes.

| Need | Today | Status |
|---|---|---|
| Run checks (type-check, build) and read the result | Real esbuild + TypeScript checks; auto-verify runs preview audit; live-provider observation pending | PARTIAL |
| *See* the running app (DOM, console, network, pixels) | Bridge console/network/DOM audit and optional `inspect_preview` screenshot; no automatic visual judgement or live run | PARTIAL |
| Search the whole repo | Request-query BM25 orders project context; repo symbol map plus read/grep tools; no worker/hash cache | PARTIAL |
| Safe undo | Checkpoints, per-turn undo, locks | VERIFIED |
| Approval gates for risky actions | 2 of 4 gates, toast/confirm | PARTIAL |
| Persistent rules across sessions | Project Knowledge + canonical `/.unq/rules.md`; Settings and `update_rules` persist/checkpoint it | PARTIAL |
| Ask questions mid-task | Inline `ask_user` options/custom/Skip card; AbortSignal clears the pending wait | PARTIAL |
| Resume after interruption | Stream continuation core only; no run state | PARTIAL |
| Prove its claims | Bounded verify loop, persisted receipt and chat badge; live-provider observation and automatic visual judgement pending | PARTIAL |

**Self-critique (honest).** The recurring failure mode of this repo has been *building core modules and tests without wiring them* (v3.5.0/v3.6.0 added 10+ modules with zero production importers). From now on a capability is not credited until a production import path, a UI surface and a test exist; the matrix reflects that.

## 6 · Ground-truth tally (unversioned v3.10.0 worktree continuation — regenerate when statuses change)
| Status | Count | IDs |
|---|---|---|
| VERIFIED | 6 | 10, 13, 14, 16, 20, 29 |
| PARTIAL | 23 | 1, 2, 3, 4, 5, 6, 7, 9, 12, 15, 17, 18, 19, 23, 24, 25, 26, 32, 34, 36, 38, 39, 40 |
| MISSING | 8 | 8, 11, 27, 28, 33, 35, 37, 41 |
| ENV-LIMITED | 0 | (sub-features only: #19 cloud sync, #28 KV/R2, #32 real deploys need user credentials) |
| TRACK-B | 4 | 21, 22, 30, 31 |
| **Total** | **41** | |

## 7 · Phased execution order
| Release | Scope | Closes |
|---|---|---|
| v3.6.1 | This document + governance wiring | docs only |
| v3.7.0 ✅ shipped | Native tool calling on the wire, bundled TS worker + CodeMirror squiggles, auto-run DOM audit + vision snapshot, `✓ Verified` receipt, fast-model routing, RecoveryCard tests | #16 VERIFIED · #0 streaming VERIFIED · #1 #2 #4 #9 advanced, still PARTIAL (no live-LLM run) |
| Milestone C (unversioned planning) | Immediate handoff tranche: Project Brain in context, `/.unq/rules.md`, `ask_user` card. Broader future work (per-hunk diff UI, leak-scanner surfaces, `.env` editor, inline permission cards) must be scoped separately. | #3 #6 #7 now wired; #11 #12 #39 #40 remain open |
| v3.9.0 | Deploy history/rollback + stages, `/api/share` + portable HTML, visual ERD + auth/storage scaffolds, npm manager, a11y audit, asset drop, component browser, insights/audit log | #15 #17 #24–#28 #32 #33 #37 #38 #41 |
| v4.0.0 | Flagship UI/UX pass, full e2e + visual QA, truth-sync of every doc | polish |
| Later (Track B) | `IRuntimeEngine` container adapter, server cron/queues, Yjs, hosted metering | #21 #22 #30 #31 #34/#35 hosted halves |
**30-day cadence:** the original week-by-week schedule is historical planning only, not a release commitment; no version is reserved for the current Milestone C handoff tranche. A release ships only after its full gate suite passes.

## 8 · Sprint 1 execution tranche & Next-Level Blueprint
- Full static-first ($0 server cost) platform expansion blueprint committed at `DOCS/11-NEXT-LEVEL-BLUEPRINT.md`.
- **Sprint 1 shipped (unversioned, branch `gemini`):** wired all 4 dormant static core engines (`npmSearch`, `hunkDiff`, `a11yChecks`, `erd`) + visual `EnvEditor` (`leakScanner`) into production UI, and expanded the AI agent tool catalogue from 12 → 19 tools (`search_npm`, `install_package`, `remove_package`, `scan_secrets`, `audit_a11y`, `create_checkpoint`, `generate_migration`). Verified on Node v22.24.0: `verify:docs`, `tsc --noEmit`, `eslint src`, Vitest **63 files / 767 tests**, and `vite build`.
