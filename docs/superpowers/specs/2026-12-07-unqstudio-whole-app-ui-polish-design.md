# UnQStudio Whole-App UI Polish — Design

**Date:** 2026-12-07

**Status:** Approved by user on 2026-12-07

**Product mode:** Operate — browser-native AI coding studio

**Scope:** Whole user-facing app; visual/interaction refinement, not a rebrand

## Intent

Make UnQStudio feel like a carefully designed developer workbench rather than a collection of generic AI-builder patterns. The user should quickly understand where to start, what is happening while the model works, how to inspect the result, and how to recover or publish it. The interface must stay useful to developers who value control, model choice, local-first data, code access, and honest build status.

## What exists today

- The route shell includes Home, Projects, Chats, a project Workspace, Settings, account/connectors, and Publish/Share. Workspace contains Chat, Preview, Code, Theme, History, and other inspection tools. The app also includes template browsing/previews, project settings, import flows, command palette, auth/key onboarding, vault dialogs, and shared modals/sheets/toasts; the whole-app pass includes these shared surfaces and overlays as well.
- The desktop Home offers a prompt composer, starter prompts, template starters, a showcase, project import/search, and a sidebar New Project action. The mobile Home removes most of those lists but retains a large Aurora backdrop and gradient headline.
- Workspace actions are split across the app TopBar, Chat header/composer, Preview toolbar, and mobile preview bar. This makes the product capable, but several adjacent control rows compete for attention.
- `src/index.css` and UI primitives include ambient violet washes, gradient text/buttons, glow shadows, glass blur, rise animations, and many pill treatments. `DOCS/09-UIUX-MASTER-SPEC.md` documents these additions; they are the main visual conventions to refine, not an instruction to replace the product's identity.
- Existing screens already contain valuable product-specific details—real project previews, file paths, build diagnostics, verification receipts, and explicit recovery actions. These should become the visual focus.
- Committed screenshots are from v3.1/v3.3/v3.7 and may not represent the current v3.10 code. The current E2E command could not start because the Playwright Chromium executable is absent in this environment; that verification limitation must be reported unless browser QA becomes available.

## Approaches

1. **Home-only cleanup.** Remove repeated launch choices and tighten the empty state. This is low risk, but leaves the workspace, settings, and publishing surfaces visually inconsistent.
2. **Whole-app craft pass — selected scope.** Refine the shared visual language and the main surfaces together while preserving existing brand cues, navigation, features, and data behavior. This addresses the user's selected full-app scope and fixes the system-level causes of repetition instead of polishing one page in isolation.
3. **Full rebrand/rewrite.** Replace the visual identity and reconsider navigation and workflows. This has the largest visual change, but introduces avoidable behavior and regression risk; the user asked for polish, not a new brand or product.

The user selected the whole-app pass and approved this design as written on 2026-12-07. The implementation plan and all UI changes must follow this direction.

## Proposed design

### Product character

Treat UnQStudio as a precise, approachable workbench. Its personality should come from clear states, real project content, useful detail, and consistency—not from visual effects layered over every surface. Make the product's distinctive value (describe → edit → verify → publish, with local control) visible through the interface itself.

### Visual language

- Keep the existing Geist UI / Geist Mono code typography, light and dark themes, neutral surface ladder, logo, and indigo signature accent.
- Use indigo as a solid semantic accent for the primary action, selected navigation, focus, and meaningful state. Keep success/warning/error colors semantic and never make color the only cue.
- Remove decorative gradient text, ambient page washes, glow shadows, and routine hover-lift / staggered entrance effects. Avoid glass blur except where a true overlay needs separation.
- Keep user-selected theme and Aurora preferences functional. Aurora may remain an optional, restrained Home treatment, but must not overpower the task or reduce text contrast.
- Use one consistent control vocabulary: familiar buttons, tabs, fields, rows, and menus; fewer full-pill surfaces; card containers only when they communicate grouping or interaction. No nested cards for basic layout.
- Motion should answer an action or state change (open, select, build, error, success), remain brief, and honor reduced motion.

### Information hierarchy and screen behavior

- **Home:** one clear project-start composer. Remove duplicate prompt/template choice clusters from the hero; keep templates discoverable through the existing showcase / new-project paths. Make recent projects useful when populated and the zero-project state compact and actionable without duplicating the primary CTA.
- **Projects and Chats:** retain search, filtering, sorting, pin/archive, and project actions. Replace oversized dashed empty boxes with concise guidance and one obvious next action. Keep lists readable and touch-friendly.
- **Workspace / Chat:** retain chat-first opening and all existing modes, model picker, attachments, skills, queue, agent activity, verification, recovery, and undo. Give the current task and actionable status stronger hierarchy than utility badges or repeated controls. A missing-model state should give a direct route to connect/configure a model while preserving Retry.
- **Workspace / Preview and Code:** preserve all preview, viewport, route, console, inspector, editor, diagnostics, search, and history capabilities. Group controls by task and move low-frequency utilities into existing menus where possible; do not remove functionality. Make blank/building/error/ready states visually distinct and honest.
- **Settings, account, connectors, and Publish:** preserve existing sections and workflows. Apply the same typography, spacing, surfaces, labels, focus, disabled, loading, and error conventions; reduce repeated decorative cards and distinguish primary actions from utilities.
- **Desktop and mobile:** preserve the app shell, sidebar, mobile bottom navigation, workspace swipe behavior, sheets, keyboard/safe-area handling, and project data. Adapt layouts for each context rather than shrinking desktop controls; verify narrow phones, tablet/intermediate widths, and landscape.

### Sketches

Desktop Home:

```text
┌ Sidebar: Home / Projects / Chats / Templates ─┬ Main ────────────────────┐
│ New project (one clear entry)                 │ Start a project           │
│ Recent projects                               │ [Describe what to build…] │
│                                               │ [Build ▾] [Model] [Send]  │
│                                               │ Recent projects / empty  │
│                                               │ Templates (secondary)    │
└───────────────────────────────────────────────┴──────────────────────────┘
```

Workspace:

```text
┌ Project + Preview/Code + undo/redo + Publish ────────────────────────────┐
│ Chat: conversation, activity, recovery     │ Preview: route + viewport  │
│                                            │ app canvas                  │
│ Composer                                   │ Console / inspector on ask  │
└────────────────────────────────────────────┴─────────────────────────────┘
```

Mobile keeps Home / Projects / Chats navigation outside a project. Inside a project, keep the project header and Chat ⇄ Preview swipe; show contextual preview actions without covering the canvas or keyboard.

## Goals

1. A user can find the primary action on each major view without scanning multiple equally loud controls.
2. The most common journey—start project, send a request, inspect progress/result, recover from an error, then publish—has one coherent hierarchy across desktop and mobile.
3. Empty, loading, disabled, error, success, and no-model states explain what happened and what the user can do next.
4. Shared components and semantic tokens create consistent light/dark appearance, focus, hover/pressed, and disabled states.
5. Preserve all existing user-facing functionality, local-first behavior, routes, persistence keys, model settings, projects, and data.

## Non-goals and constraints

- No rebrand, logo replacement, new marketing claims, or invented product metrics.
- No new AI, runtime, backend, storage, authentication, or publishing capabilities.
- No feature removal, route changes, persisted-key changes, or new dependencies.
- Product UI copy remains in English as it is today; this design task does not add localization.
- Keep changes in the existing React 19 / Tailwind 4 / Vite architecture and follow `ui → store → core` layering.
- Preserve mobile safe areas, keyboard handling, reduced-motion support, visible focus, accessible names, minimum touch target expectations, and existing component/test selectors where practical.

## Acceptance criteria

- The Home hero no longer presents multiple competing prompt/template rows; the existing template and import capabilities remain reachable.
- Empty Projects and Chats states are compact and helpful, with no decorative oversized dashed container.
- Home, navigation, workspace chrome, chat composer, preview toolbar, code mode, settings, connectors, and publish surfaces share a restrained token-based visual language in both themes.
- No decorative gradient headline, broad ambient glow, or routine entrance choreography remains in the refreshed surfaces. User-triggered transitions and user-selected background preferences remain supported.
- Toolbar controls retain accessible labels and behavior; low-frequency actions remain discoverable if regrouped.
- No horizontal overflow or clipped focus at 320px, 390px, intermediate/tablet, and 1440px layouts; mobile portrait/landscape and dark/light variants are checked.
- Keyboard navigation, reduced motion, loading/empty/error/success states, and the primary start-to-preview/publish path receive automated coverage and browser inspection where the environment permits.
- The repository's documentation sync and required quality gates pass. If Chromium remains unavailable, report that clearly and do not claim browser visual verification.

## Approval

Approved as written by the user on 2026-12-07. UI implementation starts after the implementation plan is reviewed.
