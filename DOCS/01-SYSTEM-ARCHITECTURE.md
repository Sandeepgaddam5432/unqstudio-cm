# 01 · System Architecture

UnQStudio v2.0 is a **static SPA + optional edge functions**. Everything that matters (projects, chat, keys, builds) runs in the user's browser.

## 5 layers + edge

```
┌──────────────────────────────────────────────────────────────────────────┐
│ L5  UI            src/ui/**  (React 19, Tailwind 4, Floating UI)          │
│     Home · Workspace(Studio | Code) · Chat · Preview · Settings · Auth    │
├──────────────────────────────────────────────────────────────────────────┤
│ L4  State         src/store/**  (Zustand; persist → localStorage)         │
│     app · settings · chatPrefs · chat · workspace · vault · auth …        │
├──────────────────────────────────────────────────────────────────────────┤
│ L3  AI engine     src/core/ai/**                                          │
│     registry(models.dev) · modelFetcher · stream adapters · parser ·      │
│     patch engine · orchestrator · AES-GCM vault                           │
├──────────────────────────────────────────────────────────────────────────┤
│ L2  Runtime       src/core/runtime/**   esbuild-wasm · VFS resolver ·     │
│                   esm.sh CDN cache · sandboxed iframe · inspector bridge  │
├──────────────────────────────────────────────────────────────────────────┤
│ L1  Storage/Sync  src/core/vfs/** (IndexedDB) · src/core/auth/** (Drive,  │
│                   Gist) · src/core/deploy/** (git hosts)                  │
└──────────────────────────────────────────────────────────────────────────┘
        │ optional                                  │ static assets
        ▼                                           ▼
┌───────────────────────────────┐      ┌───────────────────────────────────┐
│ EDGE  functions/api/*.ts      │      │ public/ models-registry.json,     │
│  models-dev  (live registry)  │      │ logo.svg, llms.txt, sitemap …     │
│  auth/github (OAuth proxy)    │      └───────────────────────────────────┘
└───────────────────────────────┘
```

Dependency rule: `ui → store → core`; `core` never imports `ui`. Edge functions are standalone (Web APIs only).

## Module boundaries & ports

```ts
// src/core/runtime/types.ts
interface IRuntimeEngine {
  readonly id: string; readonly name: string
  init(onProgress?: (p: EngineProgress) => void): Promise<void>
  build(input: BuildInput): Promise<BuildResult>
  dispose(): Promise<void>
}
// src/core/vfs/types.ts — persistence port (IdbAdapter in browsers, MemoryAdapter in tests)
interface IStorageAdapter { /* projects, files, checkpoints, stats — see file */ }
// src/core/ai/providers.ts — provider contract (data, not classes)
interface IAIProvider /* = ProviderDef */ {
  id: string; name: string; kind: 'openai' | 'anthropic'; baseUrl: string
  models: ModelDef[]; local?: boolean; noKey?: boolean; headers?: Record<string,string>
}
//   streamChat(req: StreamRequest): AsyncGenerator<StreamChunk>   (src/core/ai/stream.ts)
// src/core/auth/types.ts
interface IAuthProvider {
  readonly id: 'google' | 'github'
  isConfigured(): Promise<boolean>
  signIn(): Promise<AuthSession>
  signOut(): Promise<void>
  getSession(): AuthSession | null
}
```

## End-to-end data flows

**Prompt → preview**
```
Composer.onSubmit → store/chat.send → orchestrator.buildMessages(vfs, pinned, history)
  → stream.streamChat(provider adapter: OpenAI-compatible | Anthropic)  [fetch + SSE, direct from browser]
  → parser (artifact grammar: <think>, <file>, <patch>) → apply.ts → VFS (checkpoint first)
  → useLiveBuild (debounced) → IRuntimeEngine.build → srcdoc → sandboxed <iframe>
  → bridgeScript postMessage → error catcher / inspector
```

**Model discovery**
```
Settings key saved ─debounce→ modelFetcher.fetchLiveModels(provider,key)
   ├─ ok  → enrich with models.dev metadata → store/models cache → ModelPicker
   └─ CORS/401 → fallback: models.dev catalog (registry) + manual custom model id
registry load order: /api/models-dev (edge, s-maxage 1h) → models.dev/api.json → /models-registry.json
                     cached in IndexedDB `unqstudio-registry` (24h TTL)
```

**Optional sign-in & cloud sync**
```
Google: GIS token client (browser only) → Drive appDataFolder JSON backup/restore
GitHub: /api/auth/github?action=login → github.com authorize → callback (code+state)
        → edge exchanges code with GITHUB_CLIENT_SECRET → token handed to the SPA (hash fragment)
        → used for repo import/push/Pages deploy + private Gist sync
```

## Deployment topology
Cloudflare Pages: `npm run build` → `dist/`; `functions/` compiled by Pages automatically. See `DOCS/05-AUTH-SEO-DEPLOY.md`.

## v3.0 architecture additions
- **Shell**: `App.tsx` = `AppSidebar` + routed main (`Home` | `Workspace`). Phones use `BottomSheet` for every Modal/Drawer/Dropdown sheet; `useVisualViewport` publishes `--kb-inset`.
- **Project record** (`ProjectMeta`): `thumbnail`, `starred`, `knowledge`, `bookmarks` (IndexedDB schema version unchanged).
- **AI**: `chat.send` (stream + apply) ← wrapped by the bounded agent/verify loops. `buildProjectContext` injects Project Knowledge from canonical `/.unq/rules.md` (legacy metadata fallback), ranks request-relevant files with Project Brain BM25, and retains the symbol-map fallback; `.env*` and the rules-file body are excluded from general context.
- **Preview bridge**: adds `thumb:capture`/`thumb` and `route:*`/`route` messages.
- Layering unchanged: `ui → store → core`; `lib/qrcode.ts`, `lib/haptics.ts` are framework-free.

## v3.1 additions
- Routing: `#/` · `#/projects` · `#/chats` · `#/p/:id` (`store/app.ts`). Sheet host state `useApp.sheet`; Activity inspector `useApp.activity`.
- Personalization: `store/prefs.ts` → `core/ai/userContext.ts` → `core/ai/prompts.ts` (Instructions, Memory, enabled Skills from IndexedDB `unq-skills`). Layering unchanged (core never imports store).
- Message queue + completion chime live in `ui/chat/ChatPanel.tsx`; permission gate `gate()` guards project edits and publishing.

## v3.5 additions
Core: `ai/tools.ts` (tool schemas + 4-protocol native serialisation), `ai/verifyLoop.ts` (honest receipts, bounded loop), `ai/resilientStream.ts` (3.4), `runtime/tsCheck.ts` + lazy `typecheckWorker.ts`/`typecheck.ts` (real TypeScript diagnostics), `runtime/previewAudit.ts` (network/DOM audit host logic). Layering unchanged: `ui → store → core`; the new core files import nothing from `ui/` or `store/`.

## v3.7 Verify-loop data flow (Milestone B)
`store/chat.ts` (Build turn applied) → `store/autoVerify.ts` → `runVerifyLoop` (core) → **verify**: preview esbuild-wasm result + `typecheckProject` (lazy worker) + `observePreview` over the bridge (`store/previewPorts.ts` is the port; `ui/preview/Preview.tsx` registers `requestAudit`/`requestScreenshot` so `store/*` never imports `ui/*`) → `buildReceipt` → `ChatMessage.receipt` (IndexedDB `chat:<projectId>`) → `ui/chat/VerifyReceiptBadge.tsx`. **fix**: `runToolLoop` → `streamChat({ tools })` → `StreamChunk{tool-call}` → `executeToolCalls` (`toolExecutors.ts`, locks via `applyOp`); `ask_user` awaits `ChatState.askClarification` / `ClarificationCard`, while `update_rules` writes `/.unq/rules.md` with timeline diff details → ops + one `AI: verify-loop fixes` checkpoint; whole-turn Undo still restores `checkpointBefore`. CodeMirror diagnostics call the same `typecheckProject` (`ui/code/tsDiagnostics.ts`).
