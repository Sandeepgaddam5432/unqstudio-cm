# 09 · UI/UX Master Spec (v3.1)

> Permanent design record for UnQStudio v3.1. Every future session must read this before touching `src/ui/**` or `src/index.css`.
> Reference feel: Lovable.dev — warm, layered, calm, native-app on mobile. We implement *our own* code; only the visual language is matched.

## 1. OKLCH depth ladder (`src/index.css`)
Surfaces are **layered**, never flat. Depth is expressed with five steps, not borders alone.

| Token | Light | Dark |
|---|---|---|
| `--bg-depth` (page gutter, behind everything) | `oklch(95.49% 0 107)` | `oklch(20.42% .002 107)` |
| `--bg-base` | `oklch(96.99% 0 107)` | `oklch(23% .002 107)` |
| `--bg-primary` (cards, composer, sheets) | `oklch(98.51% 0 107)` | `oklch(24.74% .002 107)` |
| `--bg-secondary` (user bubble, raised) | `oklch(99.99% 0 107)` | `oklch(27.2% .002 107)` |
| `--bg-muted` | `oklch(56.74% .009 106.68 / .16)` | `oklch(56.74% .009 106.68 / .08)` |
| `--bg-translucent` | `oklch(100% 0 0 / .8)` | `oklch(24.74% .002 107 / .8)` |
| `--fg-primary` | `oklch(10% 0 0)` | `oklch(100% 0 0)` |
| `--fg-secondary` | `oklch(30% .001 107)` | `oklch(90.95% .002 107)` |
| `--fg-tertiary` | `oklch(50% .001 107)` | `oklch(72.34% .002 107)` |
| `--fg-quaternary` | `oklch(69% .001 107)` | `oklch(56.74% .002 107)` |
| `--border-depth` | `oklch(82.1% 0 107 / .4)` | `oklch(30.42% .004 107 / .4)` |
| `--bg-accent` (signature, **one accent per view**) | `oklch(52.43% .2396 264.41)` | same |

Legacy v3.0 tokens (`--c-bg`, `--c-panel`, `--c-subtle`, `--c-raised`, `--c-line`, `--c-fg`, `--c-muted`, `--c-faint`) are **aliased onto the ladder** so the existing components inherit the new depth without rewrites. `--c-accent` stays the brand/warm accent for chat chrome; `--bg-accent` (blue) is used for the primary action of a view (Publish).
Rule: no neon, no rainbow buttons, one accent per view.

## 2. Typography
- Families: `Geist Variable` (UI, `font-variation-settings: "wght" 450`), `Geist Mono Variable` (code); fallback Inter / JetBrains Mono (bundled).
- Scale: Home headline desktop `30px/1.15 -0.0225em`; mobile `24px/1.25 -0.015em`; chat prose `16px/22px`; compact labels `14px/1.43`; metadata `12px/1.33`. Utility classes: `.t-headline`, `.t-prose`, `.t-label`, `.t-meta`.

## 3. Shadows (multi-layer hairline rings)
`--shadow-surface-xs`, `--shadow-surface-md`, `--shadow-floating-md`, `--shadow-surface-xl`: each = 1px ring (`0 0 0 1px` in `--border-depth`) + soft contact shadow + ambient shadow. Dark mode swaps the ring to a lighter hairline and deepens the ambient layer. Tailwind utilities: `shadow-xs-surface`, `shadow-md-surface`, `shadow-floating`, `shadow-xl-surface`.

## 4. Motion
hover `150ms ease-out` · spatial `200ms cubic-bezier(.2,0,0,1)` · floating `250ms` · sheets `300ms cubic-bezier(.32,.72,0,1)` · thinking shimmer `1200ms linear`. All collapse under `prefers-reduced-motion`.

## 5. Aurora hero + Dashboard background (`src/ui/home/AuroraBackdrop.tsx`, `src/store/theme.ts`)
- Crisp **SVG** scene (oversized `radialGradient` ellipses), NOT a CSS `filter: blur()`. Masked at top with `linear-gradient(to bottom, transparent 0%, #000 5%)`, clipped to the Home hero (`absolute inset-0 overflow-hidden`).
- Presets: **Classic Aurora**, **Soft Horizon**, **Warm Peach**, **Minimal Monochrome**, **Custom** (user picks two hues). Mode: System / Light / Dark.
- Persisted keys: `unq.theme.mode` (`system|light|dark`), `unq.theme.bg` (preset id), `unq.theme.custom` (`{a,b}` hex JSON).

## 6. Mobile navigation (<768px)
- `MobileBottomNav`: centred floating pill (`rounded-full bg-primary/90 backdrop-blur-md shadow-floating`) with **Home · Projects · Chats**; visible only on those three views, never inside a workspace.
- Home header: left Workspace Switcher pill (avatar badge + name + chevron → workspace sheet), right Account avatar (→ Account sheet).
- Home composer: `28px` radius, optical centre `bottom: calc(55dvh - var(--composer-height) - 14px)`, `max-w-[672px]`, `min-h-[60px]` borderless textarea, left `+` menu (Attach · Import project · Add context · Databases), right **Build ▾** mode popover (Build / Chat [Free pill] / Plan), Mic, 36px inverse circular Send.
- Projects: header (title + Search + Filter), 88px rows (64×72 rounded-xl thumbnail, 14px/500 title, 12px `fg-tertiary` time, pin, `…` menu), floating `+ New project` pill above the dock. Desktop: 16:9 card grid with hover-only actions.
- Chats: header (title + search toggle + filter popover All/Unread/Scheduled/Archived), rows (title, date, file-count badge, `…`), floating `+ New chat`.
- Skeletons (`Skeleton.tsx`): calm 1200ms shimmer; shown ≤ 280ms on view switch and while a project workspace opens; shaped like header pill, avatar circle, composer card and list rows.

## 7. Workspace
- **Mobile**: one `100dvw` horizontal scroll-snap strip (`scroll-snap-type: x mandatory`, two `snap-start` panes: Chat, Preview). No persistent bottom tab bar. Top bar: 44px circular Close (X), centred Project Title pill, 44px `>` button gliding to Preview. Preview floating bottom bar: `‹ Chat` pill, `Click to add` visual-edit toggle, `…` overflow (Refresh · Change page · History · Share · Social & search · Preview in new tab) and blue `Publish` pill.
- **Desktop**: chat rail default 30% (min 320, max 768), 1px seam with 8px hit area; preview sits in an 8px `--bg-depth` gutter, radius 16, `1px --border-depth`, `--shadow-surface-xl`. Top bar 48px: project switcher + undo/redo · segmented `Preview | Code` · quiet controls + 32px accent Publish.
- Chat: user bubble right-aligned `rounded-[24px] rounded-br-[4px] bg-secondary shadow-xs 12/16 padding`; AI = borderless prose `16/22 max-w-[788px]`, hover-only actions on desktop, always visible on touch; 32px follow-up chip row above the composer; composer pinned above keyboard via `visualViewport`.

## 8. Agent transparency (`ActivityInspector`)
- In chat: collapsible `Used X tools ›` row + inline **Version card** (`bg-primary rounded-xl 1px --border-depth shadow-xs`, title + bookmark, **Details** & **Preview** buttons).
- `ActivityInspector`: full-height sheet (mobile) / right drawer (desktop). Segmented **Timeline | + Changes**, summary bar (`Worked for Xm Xs` · steps/tokens). Timeline: chronological steps — `Thought for Xs ›`, `Read`, `Edited`, `Created`, `Typecheck / Build`, `Questions answered`. Changes: expandable per-file cards with `View file`, copy-path, green/red line-numbered diff (built on `core/vfs/lineDiff.ts`).
- Data source: assistant message build activity + version snapshots (`core/ai/versions.ts`); no new network.

## 9. Settings architecture (`src/ui/settings/*`)
- `AccountMenu` (sheet/popover from avatar): account/local profile, Account settings, Connectors, Documentation (Privacy · Changelog · Security · Rules), Appearance (mode + Dashboard Background swatches), log out / guest.
- `AccountSettings`: searchable grouped list — **Preferences** (language, chat suggestions, tips, **message queue**, **generation-complete sound**), **Personalization** (Instructions, Skills [IndexedDB], Memory), **Access & Devices → Permissions** (Project edits, Publishing, Build/Auto-heal, Connectors; each Allow / Ask each time / Deny), and a link to Workspace settings.
- `ConnectorsHub`: search + category pills (Home · All · Enabled · Build · Deploy · Data) + Add custom (→ Custom Providers / HTTP MCP) + cards for GitHub, GitLab, Supabase, Netlify, Vercel, Cloudflare, custom API.
- `WorkspaceSettings`: searchable collapsible groups — Customization (Instructions, Skills, Templates, Design systems), Build & deploy (Git, MCP server, Workspace domains), Security (Privacy & Vault, Data exports).
- Persisted keys (`src/store/prefs.ts`): `unq.prefs` (language, suggestions, tips, messageQueue, completeSound, permissions, instructions, memory). Skills: IndexedDB database `unq-skills`.

## 10. Invariants carried over from v3.0
4-source model catalog; zero upstream-directory UI leaks; 3-layer zero-broken-icon system; 4-protocol custom providers; AES-GCM vault; VFS locks/checkpoints; `esbuild-wasm` runtime; multi-step agent loop; OAuth/cloud sync; `VITE_SITE_URL` SEO/AEO. Layout rules from `AGENTS.md` (min-w-0, `h-[100dvh]` grid, Floating UI popovers) still apply.

## 11. v3.2 — Glass, gestures, clean markdown, full-colour icons, real previews, full-stack
All v3.2 fixes, by milestone (read before touching UI):

### V3.2-M1
- **Glass tokens** `--glass-bg|--glass-bg-strong|--glass-border|--glass-hi|--glass-shadow` (light + dark). Utilities `.glass` `.glass-pop` `.glass-sheet` `.glass-pill` `.glass-field` `.composer-float`.
- **Accent** indigo `#5b5bd6` (dark `#8f8cff`); `data-accent=warm` is an opt-in amber ambience only.
- **No native controls:** `SelectSheet` (popover ≥640px, BottomSheet <640px) and `ColorField`/`ColorStudio` (swatches, SV pad, hue, hex/OKLCH text, contrast chip). `Select` in `Field.tsx` is an `<option>`-compatible shim over SelectSheet.
- **Haptics** default OFF, toggle in Appearance → Haptics (`unq.haptics`).

### V3.2-M2
- **Model picker:** default tab *Recommended* = sections Recommended · Reasoning · Coding · Vision · Fast / Free · Custom & Local (max 6 each, a model appears once). Row = brand icon + name + one subtle pill (`Free` > `Reasoning` > `Coding` > `Vision` > `Fast`) or ✓ when active. Other tabs unchanged.
- **Brand icons:** `data-brand-colour` = `full` | hex | `ink`. Never apply `grayscale`, `invert` or forced `currentColor` to coloured brands.
- **Sheet physics:** `sheetPhysics.ts` (`findScrollParent`, `insideHorizontalScroller`, `shouldEngageSheetDrag`, `sheetTranslate`). Mark any drag-sensitive widget with `data-no-sheet-drag`.

### V3.2-M3
- **Swipe shell (<768px):** `[data-mobile-shell]` > `[data-shell-pane=home|projects|chats]`. Pill indicator `[data-nav-indicator]` = `translateX(var(--nav-progress) * 92px)`. Route commits on settle.
- **Template previews:** `[data-template-thumb=idle|loading|ready|error]` wraps `iframe[data-template-iframe]` (sandbox allow-scripts, pointer-events none in cards). No wireframe art anywhere.

### V3.2-M4
- **Chat prose invariant:** no `<|tool_call`, `<patch_file`, `<<<<<<< SEARCH`, `=======`, `>>>>>>> REPLACE` may reach the DOM text of an assistant message; they become `[data-tool-card=Create|Rewrite|Patch|Delete|Tool]` (collapsed by default, `[data-tool-diff]` when expanded).
- **Composer (`[data-composer]`):** row 1 textarea; row 2 `[data-composer-toolbar]` = `[data-composer-plus]` + `[data-mic]` | `[data-mode-trigger]` + model pill | `[data-composer-send]`. `/` opens `[data-slash-menu]`; picks render `[data-skill-pill]`; recording shows `[data-recording]`.

### V3.2-M5
- **Connectors Hub:** `[data-connector-card=<id>]` with `[data-brand-tile]` containing `svg[data-brand-colour]` (full artwork or official hex; `ink` only for black-by-design marks). `[data-connector-connect]` toggles `[data-connector-form]`; `[data-add-custom]` opens `[data-custom-form]`.
- **Database panel:** `[data-supabase-fullstack]` with `[data-scaffold-fullstack]` and the SQL generator. Full-stack apps are first-class: DB + Auth + Realtime + UI.

---

## v3.3 — True Lovable mobile UX (fix log)

| # | Area | Fix |
|---|------|-----|
| M1 | **Home** | Mobile Home is a locked `100dvh`, zero-scroll screen: workspace pill (left) + avatar (right), `What should we build today?` and the glassy composer (`+`, `Build ▾`, model pill, mic, send) centred over the aurora. The templates showcase, quick-prompt chips and "Start from" strip are gone from mobile Home (desktop launchpad unchanged). Templates/starters moved to **Projects → `+ New project` → Blank / From template / Import** (`NewProjectSheet`). |
| M1 | **FABs** | Home shows **no** `+ New project` / `+ New chat`. Projects shows exactly one `+ New project`, Chats exactly one `+ New chat`, both centred above the nav pill. FABs render only while their pane is active (`PaneActive` context) and live inside a `contain: layout paint` pane, so the old "fixed button of a neighbouring pane shows through" duplicate is impossible. |
| M2 | **Pager** | `SwipePager` replaces scroll-snap: clipped viewport (`overflow:hidden`) → one GPU flex track (`translate3d`) → panes `flex: 0 0 100%`, `contain: layout paint`. Touch engine: 8px axis lock, 1:1 finger tracking, edge rubber-band, distance (28%) / velocity (0.4px/ms) settle, spring `cubic-bezier(.22,1,.36,1)` 300ms. Inactive panes are `visibility:hidden` + `inert` at rest, so exactly one `G` avatar / header is visible and nothing can double-render. Home's header is `absolute` inside its own pane (it used to be `position: fixed`, which bled across panes). The nav pill follows the finger via `--nav-progress` (`html[data-nav-drag]` disables its own spring while dragging). Used for Home ⇄ Projects ⇄ Chats **and** workspace Chat ⇄ Preview (`data-snap-strip`). |
| M2 | **Springs** | Global tokens `--ease-sheet/--ease-spatial/--ease-spring = cubic-bezier(.22,1,.36,1)`, sheets 300ms, popovers 260ms scale/slide, workspace open `animate-ws-in`, close (✕) `animate-ws-out` then navigate. Only `transform`/`opacity` animate. |
| M3 | **Model selector** | No `autoFocus` (opening never raises the keyboard). `BottomSheet fill` = fixed 85dvh flex column with an opaque header and an `overflow:hidden` body; `ModelPicker` owns ONE scroller (`touch-action: pan-y; overscroll-behavior-y: contain`) whose search + pills sit in an opaque `sticky z-20` header (zero bleed-through). **Root cause of the old dead scrolling:** the sheet body was not a flex container, so the virtualised list grew to full height and its inner `scrollTop` never changed. Sheet swipe-to-dismiss now engages only from the handle, or for a strictly downward (>12px, vertically dominant) drag that **started** at `scrollTop <= 0`. Tabs: Recommended · Configured · Favorites ⭐ · Custom · All Providers. `dedupeModels` / `canonicalModelKey` collapse alias + dated snapshots and cross-provider duplicates (configured providers win). |
| M4 | **Home → Chat** | `startProjectFromPrompt` creates the project, queues the prompt, forces the **Chat** pane and navigates; the chat renders the user bubble immediately (optimistic pending bubble) and the controller streams the reply. `useChat.send` no longer drops the message when no key is configured: it persists the user message plus an actionable assistant error (and opens onboarding / vault unlock) so **Retry** works. A project always opens on Chat. |
| M4 | **Assistant header** | Hammer badge removed; quiet brand dot + `UnQStudio` + `· model`; editorial `Thought` / `Thinking…` disclosure (no boxed card). |
| M5 | **CORS proxy** | `functions/api/proxy.ts` (see `DOCS/05`), client `src/services/llm/*`, `Route via UnQStudio CORS Proxy` toggle in the custom-provider modal (ON by default for non-local https). `/models` probes `{base}/models` then `{base}/v1/models` and saves the base that answered. |
| fix | **Composer** | The model pill's wrapper is now a flex container so a long model name truncates instead of overflowing onto Send (pre-existing at 375px / chat rail). |

E2E: `scripts/e2e.mjs` § "v3.3" drives real CDP touch events for the swipe/scroll checks. Screenshots: `DOCS/screenshots/v33-*.png`.

## 12. v3.8 — Premium gradient system (historical; superseded by §15)
- **Rule:** the OKLCH ladder (§1) is frozen (e2e-pinned). Premium identity is a *layer* in `src/index.css` ("v3.8 premium system"): `--grad-accent` (135deg `#6366f1→#7c6cf0→#a855f7`), `--grad-accent-soft`, `--glow-accent`, `--ring-focus`.
- **Utilities:** `.grad-accent` (gradient surface), `.grad-soft` (12% gradient wash), `.text-grad` (gradient headline word), `.shadow-glow-accent`, `.card-lift` (hover translateY −3px + shadow), `.animate-rise` + `.rise-1..4` (staggered hero entrance, 55ms steps). All collapse under `prefers-reduced-motion`.
- **Ambient depth:** body gets two fixed radial accent washes (7%/5%); glass blur raised to 22px saturate(170%); composer gains an indigo-tinted float shadow.
- **Where the gradient is used (one accent per view):** primary accent buttons (Publish, Send, New Project, FABs), mobile nav indicator, active segmented/tab underlines, sidebar active pill + project avatars (deterministic per-name hue gradients), palette selection. Neutral inverse `primary` buttons stay monochrome.
- **Type:** `.t-headline` raised to 27px mobile / 38px desktop, tracking −0.028em desktop. Section headers use count pills + subtitles (Home/Projects/Chats); `Section` primitive has a gradient accent bar; form `Label`s are 11px uppercase micro-labels.

## 13. v3.9 — Resizable panels, provider organization, bare composer
- **Rule:** every divider is a visible drag affordance. `SplitPane` (`src/ui/primitives/SplitPane.tsx`) handle = 13px hit zone with a centered three-dot grip pill (70% opacity at rest, accent + glow while dragging/focused), hairline, `aria-valuenow`, double-click reset, arrow-key resize. Negative margins keep the layout footprint at ~1px.
- **Sidebar:** desktop `AppSidebar` width drags 200–420px (persisted `unq.sidebarW`, double-click resets to 256); collapsed rail stays 56px. **Theme panel:** `RightPanel` theme aside drags 220–480px (persisted `unq.themeW`, reset 288). Mobile keeps swipe pager/sheets (no pixel resize).
- **Providers:** picker provider headers carry icon tile + name + "N models · key saved / needs key / no key needed" subline + Active badge + chevron. Flat lists (Recommended/search/Favorites/Recents) print the provider name on every model row (`data-row-provider`); search results group by provider under the capped summary; models nested under a provider indent. Providers Hub rows use the same subline ("N models · capability · key status · using <model>"); compat badges removed.
- **Composer:** textarea is bare — no border/bg/shadow/ring box inside the glass shell (`shadow-none rounded-none focus:ring-0`); the shell itself takes a `focus-within` accent ring.

## 14. v3.10 — Publish gate UX + craft-floor browser surfaces
- **Publish errors are copy, not codes:** leak-gate failures throw `Secret leak check failed — nothing was published.` + `file:line [kind] masked… — remediation` lines, surfaced unchanged by Git/Deploy/Download tabs (log + toast). No modal, no new screen — the existing error surface carries it.
- **Browser surfaces (impeccable craft floor):** `caret-color: var(--c-accent)` on input/textarea/select; placeholders use `--fg-tertiary` (≥4.5:1 both themes) — `--fg-quaternary` is reserved for decorative micro-labels, never for text a user must read to complete a task.

## 15. v3.10.0 — Whole-app UI craft pass (approved 2026-12-07)
This current direction supersedes the v3.8 premium-gradient layer in §12 while retaining the brand and behavior contracts:
- Keep Geist UI / Geist Mono, the existing logo and neutral ladder, indigo accent, light/dark themes, the user's warm-accent and Aurora preferences, navigation, routes, local-first storage, and every existing control/action. No new dependencies, feature removal, key changes, or backend behavior.
- Use solid semantic accent for primary/selected states and compact rounded segmented controls; preserve success, warning, and error cues. Keep visible focus, accessible names, keyboard dismissal, safe areas, and touch reachability.
- Non-overlay cards, composer, navigation, and fields are solid token surfaces. Reserve restrained blur/elevation for actual dialogs, sheets, popovers, and other overlays. No ambient page wash, gradient headline/button, glow shadow, routine hover lift, or staggered entrance choreography on refreshed surfaces.
- Keep brief action/state transitions and calm loading shimmer; honor `prefers-reduced-motion`. Do not treat motion, color, or a decorative container as the only status signal.
- The shared-primitives tranche applies this language to Button, Switch, Tabs/Segmented, fields, EmptyState/Section, Modal/Drawer, Popover, Toast, sheet, select, color, and tooltip surfaces. Home and navigation now use one primary composer, with templates retained in the existing showcase/New Project paths and GitHub/ZIP imports still reachable. Projects and Chats use compact guidance beside their existing next actions; cards, workspace switcher, sidebar, and mobile dock use solid semantic surfaces. Aurora remains user-selectable at reduced intensity.
- Chat keeps its three-zone header / conversation / composer layout and all current affordances. Give the prompt and meaningful progress/error/recovery/verification states precedence over utility badges; keep Send as one solid accent action and Queue/Stop separately discoverable. Use compact neutral surfaces for user turns, activity/version rows, and follow-up actions. Preserve model/mode and provider setup + Retry, attachments, voice, file mentions, Skills, enhancement, queue, undo, clarification answer/skip, and accurate `Verified` / `Needs attention` / `Unverified` states. No model/store, persistence, or action contract changes.
- Workspace / Preview / Code retain the mobile Chat ⇄ Preview swipe, pane indicator, route navigation, viewport selection, visual edit, console, popout/fullscreen, screenshot, zoom, rotation, custom viewport, appearance, search/replace, editor tabs, file tree, diagnostics, diffs, tokens and history. Group primary browser actions in a solid compact toolbar; leave screenshot and less-used settings reachable from the existing options menu. Distinguish no-preview, building/progress, build-error and rendered states; keep progress accessible. Code file and diff controls remain usable at narrow widths. Preserve bridge/VFS/store/persistence contracts.
- Settings, account, connectors, onboarding, vault, and Project Settings use solid neutral cards, clearer primary actions, and touch-reachable controls. Preserve all sections and actions, official connector brand colors, existing settings/sheet IDs, local-first and BYOK flows, auth/provider/vault behavior, and Project Rules editor/save/checkpoint behavior. No persisted key, permission, connector capability, or backend behavior changed.
- Publish & Share retains the live URL and QR, Share & SEO fields/save, deploy choices, Download, Git and Supabase tabs, and full-stack paths; keep the metadata preview neutral and primary actions legible. The Command Palette remains a named keyboard dialog with a labelled search, fuzzy results, solid selected row, visible focus, and unchanged command/shortcut behavior.
- Task 7 added cross-surface browser assertions. Runnable gates passed: `verify:docs`, typecheck, lint, Vitest (62 files / 746 tests), and production build (catalog sync skipped; committed snapshot retained). No Chromium executable was available, so no browser visual/viewport result is claimed.
- Keyboard and form accessibility is part of the craft floor: provide a hash-router-safe skip-to-main link, high-contrast visible focus, roving arrow/Home/End navigation and tab stops for shared tabs and single-select radio groups (including Settings, model/provider/connector filters, appearance, and custom-provider choices), plus real label-to-control associations for form fields.
- Project and chat list entries expose separately named open controls and retain row actions as siblings; do not use a click-only container or nest interactive controls. Home, Projects, and Chats share a calm editorial hierarchy and compact empty guidance without removing their primary actions.
- Browser contrast and viewport checks must be reported only after actual Chromium evidence.
