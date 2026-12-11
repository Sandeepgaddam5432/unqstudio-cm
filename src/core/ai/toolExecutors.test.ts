// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { MemoryAdapter } from '@/core/vfs/memoryAdapter'
import { createProject } from '@/core/vfs/projects'
import { VirtualFileSystem } from '@/core/vfs/vfs'
import { executeToolCall, executeToolCalls, safeRegex, type ToolExecDeps } from './toolExecutors'
import { observePreview, type PreviewObservation } from '@/core/runtime/previewAudit'
import type { ToolCall } from './tools'

const FILES: Record<string, string> = {
  '/src/components/CartButton.tsx': 'export interface CartButtonProps { label: string }\nexport function CartButton({ label }: CartButtonProps) { return <button>{label}</button> }\n',
  '/src/components/index.ts': "export * from './CartButton'\n",
  '/src/pages/Checkout.tsx': "import { CartButton } from '../components/CartButton'\nexport default function Checkout() { return <CartButton label=\"Pay\" /> }\n",
  '/src/App.tsx': "import Checkout from './pages/Checkout'\nexport default function App() { return <Checkout /> }\nconst todo = 1 // TODO fix\n",
  '/src/hooks/useCart.ts': 'export function useCart() { return [] }\n',
}
async function setup(extra: Partial<ToolExecDeps> = {}) {
  const adapter = new MemoryAdapter()
  const meta = await createProject(adapter, { name: 'T', files: FILES })
  const vfs = await VirtualFileSystem.open(adapter, meta.id)
  return { adapter, vfs, deps: { vfs, ...extra } as ToolExecDeps }
}
const call = (name: string, args: Record<string, unknown> = {}, id = name): ToolCall => ({ id, name, args })

describe('read-only executors', () => {
  it('list_files shows lines, sizes and [LOCKED] tags', async () => {
    const { vfs, deps } = await setup(); await vfs.lock('/src/App.tsx')
    const r = await executeToolCall(call('list_files'), deps)
    expect(r.content).toMatch(/\/src\/App\.tsx {2}\(3 lines, [\d.]+ (B|KB)\) \[LOCKED\]/)
    expect(r.content).toContain('/src/hooks/useCart.ts')
    expect(r.content).not.toMatch(/useCart\.ts.*LOCKED/)
  })
  it('read_file slices with line numbers, clamps ranges, reports missing files with suggestions', async () => {
    const { deps } = await setup()
    const r = await executeToolCall(call('read_file', { path: '/src/App.tsx', startLine: 2, endLine: 99 }), deps)
    expect(r.content).toContain('(lines 2-3 of 3)')
    expect(r.content).toMatch(/2\| export default function App/)
    expect(r.content).not.toMatch(/1\| import/)
    const clamp = await executeToolCall(call('read_file', { path: '/src/App.tsx', startLine: -5, endLine: 1 }), deps)
    expect(clamp.content).toContain('(lines 1-1 of 3)')
    const missing = await executeToolCall(call('read_file', { path: '/src/Chekout.tsx' }), deps)
    expect(missing.ok).toBe(false); expect(missing.content).toContain('FILE NOT FOUND')
    const near = await executeToolCall(call('read_file', { path: '/nope/Checkout.tsx' }), deps)
    expect(near.content).toContain('/src/pages/Checkout.tsx')
  })
  it('grep_search returns path:line:snippet, honours glob/case, caps matches, falls back on invalid regex', async () => {
    const { deps } = await setup()
    expect((await executeToolCall(call('grep_search', { pattern: 'Todo' }), deps)).content).toContain('/src/App.tsx:3:')
    expect((await executeToolCall(call('grep_search', { pattern: 'Todo', caseSensitive: true }), deps)).content).toBe('(no matches)')
    expect((await executeToolCall(call('grep_search', { pattern: 'export', glob: '/src/hooks/**' }), deps)).content.split('\n')).toEqual(['/src/hooks/useCart.ts:1:export function useCart() { return [] }'])
    expect(safeRegex('foo(').test('a foo( b')).toBe(true) // invalid regex → literal
    expect((await executeToolCall(call('grep_search', { pattern: 'foo(' }), deps)).ok).toBe(true)
    const big = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`/src/big${i}.ts`, 'needle\n'.repeat(20)]))
    const b = await setup(); await b.vfs.writeMany(big)
    const r = await executeToolCall(call('grep_search', { pattern: 'needle' }), b.deps)
    expect(r.content.split('\n').filter((l) => l.includes(':needle')).length).toBe(60); expect(r.content).toContain('more match')
  })
  it('find_symbols uses repoMap + projectBrain: exports, props, re-exports and reverse importers', async () => {
    const { deps } = await setup()
    const r = await executeToolCall(call('find_symbols', { query: 'cartbutton' }), deps)
    expect(r.content).toContain('CartButton (component) — /src/components/CartButton.tsx')
    expect(r.content).toContain('props: CartButtonProps')
    expect(r.content).toContain('re-exported by: /src/components/index.ts')
    expect(r.content).toMatch(/usedBy: .*\/src\/pages\/Checkout\.tsx/)
    expect((await executeToolCall(call('find_symbols', { query: 'use', kind: 'hook' }), deps)).content).toContain('useCart (hook)')
    expect((await executeToolCall(call('find_symbols', { query: 'cartbutton', kind: 'hook' }), deps)).content).toContain('no exported symbol')
  })
})

describe('mutating executors enforce locks via applyOp', () => {
  it('create/update/patch/delete apply; locked files are skipped-locked and never written', async () => {
    const { vfs, deps } = await setup()
    expect((await executeToolCall(call('create_file', { path: '/src/new.ts', content: 'export const n = 1\n' }), deps)).edit).toBe('applied')
    expect(vfs.read('/src/new.ts')).toBe('export const n = 1\n')
    expect((await executeToolCall(call('update_file', { path: '/src/nope.ts', content: 'x' }), deps)).edit).toBe('failed')
    expect((await executeToolCall(call('patch_file', { path: '/src/new.ts', patch: '<<<<<<< SEARCH\nn = 1\n=======\nn = 2\n>>>>>>> REPLACE' }), deps)).edit).toBe('applied')
    expect(vfs.read('/src/new.ts')).toContain('n = 2')
    await vfs.lock('/src/App.tsx')
    const locked = await executeToolCall(call('update_file', { path: '/src/App.tsx', content: 'hacked' }), deps)
    expect(locked.edit).toBe('skipped-locked'); expect(locked.ok).toBe(false); expect(locked.content).toContain('LOCKED')
    expect(vfs.read('/src/App.tsx')).toContain('Checkout')
    expect((await executeToolCall(call('delete_file', { path: '/src/App.tsx' }), deps)).edit).toBe('skipped-locked')
    expect((await executeToolCall(call('delete_file', { path: '/src/new.ts' }), deps)).edit).toBe('applied')
    expect(vfs.has('/src/new.ts')).toBe(false)
  })
  it('validates arguments before running anything', async () => {
    const { vfs, deps } = await setup()
    const r = await executeToolCall(call('create_file', { path: '/x.ts' }), deps)
    expect(r.ok).toBe(false); expect(r.content).toContain('missing required argument "content"'); expect(vfs.has('/x.ts')).toBe(false)
    expect((await executeToolCall(call('bogus'), deps)).content).toContain('Unknown tool')
  })
})

describe('verify_project / inspect_preview / ask_user / update_rules', () => {
  const diag = { file: '/src/App.tsx', line: 3, col: 7, code: 2322, message: "Type 'string' is not assignable to type 'number'.", severity: 'error' as const }
  it('verify_project reports build + TypeScript diagnostics from the injected real ports', async () => {
    const { deps } = await setup({ build: async () => ({ ok: true, ms: 120, errors: [] }), typecheck: async () => ({ ok: false, diagnostics: [diag], ms: 900 }) })
    const r = await executeToolCall(call('verify_project'), deps)
    expect(r.ok).toBe(false)
    expect(r.content).toContain('Build: OK (120ms)'); expect(r.content).toContain('/src/App.tsx:3:7 TS2322 error')
    expect(r.verify?.ts?.diagnostics).toHaveLength(1)
    const clean = await setup({ build: async () => ({ ok: true, ms: 1, errors: [] }), typecheck: async () => ({ ok: true, diagnostics: [], ms: 1 }) })
    expect((await executeToolCall(call('verify_project'), clean.deps)).ok).toBe(true)
    const skipTs = await executeToolCall(call('verify_project', { typecheck: false }), clean.deps)
    expect(skipTs.content).toContain('TypeScript: skipped')
    const failBuild = await setup({ build: async () => ({ ok: false, ms: 5, errors: [{ message: 'Unexpected }', file: '/src/App.tsx', line: 2 }] }) })
    expect((await executeToolCall(call('verify_project'), failBuild.deps)).content).toContain('Build FAILED (1 error)')
  })
  const obs = (over: Partial<PreviewObservation> = {}): PreviewObservation => ({ consoleErrors: [], network: [], failedNetwork: [], findings: [], observedMs: 50, earlyExit: false, ...over })
  it('inspect_preview attaches a screenshot only for vision models with visualVerify on; otherwise records skipped / unsupported', async () => {
    const shot = vi.fn(async () => 'data:image/png;base64,AAA')
    const mk = (vision: boolean, visualVerify: boolean) => setup({ preview: { observe: async () => obs(), screenshot: shot, vision, visualVerify } })
    const a = await executeToolCall(call('inspect_preview'), (await mk(true, true)).deps)
    expect(a.image).toBe('data:image/png;base64,AAA'); expect(a.screenshot).toBe('attached'); expect(a.content).toContain('Screenshot attached')
    const b = await executeToolCall(call('inspect_preview'), (await mk(false, true)).deps)
    expect(b.image).toBeUndefined(); expect(b.screenshot).toBe('unsupported'); expect(b.content).toContain('no vision')
    const c = await executeToolCall(call('inspect_preview'), (await mk(true, false)).deps)
    expect(c.screenshot).toBe('skipped'); expect(shot).toHaveBeenCalledTimes(1)
    const bad = await setup({ preview: { observe: async () => obs({ consoleErrors: ['boom'] }), vision: false, visualVerify: true } })
    expect((await executeToolCall(call('inspect_preview'), bad.deps)).ok).toBe(false)
    expect((await executeToolCall(call('inspect_preview'), (await setup()).deps)).content).toContain('no live preview')
  })
  it('ask_user waits for the UI callback; update_rules writes a lock-aware, idempotent VFS file', async () => {
    const { deps, vfs, adapter } = await setup()
    const unavailable = await executeToolCall(call('ask_user', { question: 'Which colour?' }), deps)
    expect(unavailable.ok).toBe(false); expect(unavailable.content).toContain('NOT asked')

    let receivedSignal: AbortSignal | undefined
    const hooked = await setup({ onAskUser: async (q, signal) => { receivedSignal = signal; return q.options?.[0] ?? 'custom' } })
    const controller = new AbortController()
    hooked.deps.signal = controller.signal
    const asked = await executeToolCall(call('ask_user', { question: 'Q?', options: ['red', 'blue'] }), hooked.deps)
    expect(asked.content).toBe('User answered: red')
    expect(receivedSignal).toBe(controller.signal)

    const saved = await executeToolCall(call('update_rules', { rule: 'Use pnpm', section: 'Stack' }), deps)
    expect(saved).toMatchObject({ ok: true, edit: 'applied', path: '/.unq/rules.md', detail: 'Project rule · Stack' })
    expect(vfs.read('/.unq/rules.md')).toContain('## Stack\n- Use pnpm')
    expect(vfs.meta.knowledge).toContain('Use pnpm')
    const reopened = await VirtualFileSystem.open(adapter, vfs.projectId)
    expect(reopened.read('/.unq/rules.md')).toContain('Use pnpm')
    expect(reopened.meta.knowledge).toContain('Use pnpm')
    const duplicate = await executeToolCall(call('update_rules', { rule: 'Use pnpm', section: 'Stack' }), deps)
    expect(duplicate.ok).toBe(true); expect(duplicate.edit).toBeUndefined()
    await vfs.lock('/.unq/rules.md')
    const blocked = await executeToolCall(call('update_rules', { rule: 'Use strict TypeScript', section: 'Conventions' }), deps)
    expect(blocked.edit).toBe('skipped-locked')
    expect(vfs.read('/.unq/rules.md')).not.toContain('Use strict TypeScript')

    const failing = await setup()
    vi.spyOn(failing.adapter, 'putFiles').mockRejectedValue(new Error('storage full'))
    const notSaved = await executeToolCall(call('update_rules', { rule: 'Do not leave a dirty rule', section: 'Pitfalls' }), failing.deps)
    expect(notSaved.edit).toBe('failed')
    expect(failing.vfs.read('/.unq/rules.md')).toBeUndefined()
    expect(failing.vfs.meta.knowledge).toBeUndefined()
  })
})

describe('executeToolCalls batching', () => {
  it('runs read-only calls concurrently (Promise.all), then mutations sequentially, returning results in call order', async () => {
    const log: string[] = []
    const { deps } = await setup({
      applyOp: async (_v, op, path) => { log.push(`start:${op}:${path}`); await new Promise((r) => setTimeout(r, 5)); log.push(`end:${op}:${path}`); return { status: 'applied', added: 1, removed: 0 } },
      build: async () => { log.push('build:start'); await new Promise((r) => setTimeout(r, 20)); log.push('build:end'); return { ok: true, ms: 1, errors: [] } },
      typecheck: async () => { log.push('ts:start'); await new Promise((r) => setTimeout(r, 20)); log.push('ts:end'); return { ok: true, diagnostics: [], ms: 1 } },
    })
    const calls = [call('create_file', { path: '/a.ts', content: 'a' }, '1'), call('verify_project', {}, '2'), call('create_file', { path: '/b.ts', content: 'b' }, '3'), call('read_file', { path: '/src/App.tsx' }, '4')]
    const out = await executeToolCalls(calls, deps)
    expect(out.map((r) => r.call.id)).toEqual(['1', '2', '3', '4'])
    expect(log.indexOf('build:end')).toBeLessThan(log.indexOf('start:create:/a.ts')) // reads finish before mutations start
    expect(log.indexOf('end:create:/a.ts')).toBeLessThan(log.indexOf('start:create:/b.ts')) // mutations never overlap
  })
  it('parallel read-only batch overlaps in time', async () => {
    let active = 0, peak = 0
    const slow = async () => { active++; peak = Math.max(peak, active); await new Promise((r) => setTimeout(r, 10)); active--; return { ok: true, ms: 1, errors: [] } }
    const { deps } = await setup({ build: slow, typecheck: async () => { await slow(); return { ok: true, diagnostics: [], ms: 1 } } })
    await executeToolCalls([call('verify_project', {}, 'a'), call('verify_project', {}, 'b')], deps)
    expect(peak).toBeGreaterThanOrEqual(2)
  })
  it('aborted runs refuse to execute', async () => {
    const { vfs, deps } = await setup({ isAborted: () => true })
    const [r] = await executeToolCalls([call('create_file', { path: '/z.ts', content: 'z' })], deps)
    expect(r!.content).toContain('Aborted'); expect(vfs.has('/z.ts')).toBe(false)
  })
})

describe('observePreview fast settle', () => {
  it('returns after settleMs on a clean render instead of waiting the full window', async () => {
    let t = 0
    const o = await observePreview({ getConsoleErrors: () => [], getNetwork: () => [], runAudit: async () => null, observeMs: 4000, settleMs: 1200, pollMs: 100, now: () => t, sleep: async (ms) => { t += ms } })
    expect(o.observedMs).toBeGreaterThanOrEqual(1200); expect(o.observedMs).toBeLessThan(1500); expect(o.earlyExit).toBe(false)
  })
})

describe('Sprint 1 browser-native tools: npm, secrets, a11y, checkpoints, migrations', () => {
  it('search_npm queries registry via injected fetchImpl and install/remove_package update /package.json lock-aware', async () => {
    const fakeFetch = (async () => new Response(JSON.stringify({
      objects: [{ package: { name: 'zod', version: '3.24.1', description: 'TypeScript-first schema validation' } }],
    }), { status: 200 })) as unknown as typeof fetch

    const { vfs, deps } = await setup({ fetchImpl: fakeFetch })
    const found = await executeToolCall(call('search_npm', { query: 'zod' }), deps)
    expect(found.ok).toBe(true)
    expect(found.content).toContain('zod@3.24.1')

    const inst = await executeToolCall(call('install_package', { name: 'zod', version: '3.24.1' }), deps)
    expect(inst.ok).toBe(true)
    expect(inst.edit).toBe('applied')
    expect(vfs.read('/package.json')).toContain('"zod": "^3.24.1"')

    await vfs.lock('/package.json')
    const blocked = await executeToolCall(call('remove_package', { name: 'zod' }), deps)
    expect(blocked.ok).toBe(false)
    expect(blocked.edit).toBe('skipped-locked')

    await vfs.unlock('/package.json')
    const removed = await executeToolCall(call('remove_package', { name: 'zod' }), deps)
    expect(removed.ok).toBe(true)
    expect(removed.edit).toBe('applied')
    expect(vfs.read('/package.json')).not.toContain('"zod"')
  })

  it('scan_secrets masks leaked credentials and flags publish blockers', async () => {
    const { vfs, deps } = await setup()
    const clean = await executeToolCall(call('scan_secrets'), deps)
    expect(clean.ok).toBe(true)
    expect(clean.content).toContain('Secret scan clean')

    const fakeKey = 'sk-ant-api03-1234567890abcdefghijklmnop'
    await vfs.write('/.env', `VITE_ADMIN_SECRET=${fakeKey}\n`, { actor: 'user' })
    const dirty = await executeToolCall(call('scan_secrets'), deps)
    expect(dirty.ok).toBe(false)
    expect(dirty.content).toContain('anthropic-key')
    expect(dirty.content).toContain('client-env-secret')
    expect(dirty.content).not.toContain(fakeKey)
  })

  it('audit_a11y catches low-contrast CSS tokens, missing img alt, and unlabeled icon buttons', async () => {
    const { vfs, deps } = await setup()
    await vfs.write('/src/index.css', ':root { --bg: #ffffff; --fg: #e5e5e5; }\n', { actor: 'user' })
    await vfs.write('/src/Bad.tsx', 'export function Bad() { return <div><img src="/a.png" /><button><Trash2 /></button></div> }\n', { actor: 'user' })
    const res = await executeToolCall(call('audit_a11y'), deps)
    expect(res.ok).toBe(false)
    expect(res.content).toContain('contrast:fail')
    expect(res.content).toContain('img-alt')
    expect(res.content).toContain('button-label')
  })

  it('create_checkpoint saves a named manual checkpoint', async () => {
    const { vfs, deps } = await setup()
    const before = vfs.listCheckpoints().length
    const res = await executeToolCall(call('create_checkpoint', { label: 'Before checkout refactor' }), deps)
    expect(res.ok).toBe(true)
    expect(vfs.listCheckpoints().length).toBe(before + 1)
    expect(vfs.listCheckpoints().at(-1)?.label).toBe('Before checkout refactor')
  })

  it('generate_migration validates schema, writes sequential SQL + optional seed, and respects locks', async () => {
    const { vfs, deps } = await setup()
    const invalid = await executeToolCall(call('generate_migration', {
      name: 'bad',
      tables: [{ name: 'posts', columns: [{ name: 'title', type: 'text' }] }],
    }), deps)
    expect(invalid.ok).toBe(false)
    expect(invalid.content).toContain('no primary key')

    const tables = [
      {
        name: 'notes',
        rls: 'owner',
        ownerColumn: 'user_id',
        realtime: true,
        columns: [
          { name: 'id', type: 'uuid', pk: true },
          { name: 'user_id', type: 'uuid', notNull: true },
          { name: 'title', type: 'text', notNull: true },
        ],
      },
    ]
    const first = await executeToolCall(call('generate_migration', { name: 'create notes', tables, includeSeed: true, seedRows: 3 }), deps)
    expect(first.ok).toBe(true)
    expect(first.path).toBe('/supabase/migrations/0001_create_notes.sql')
    expect(vfs.read('/supabase/migrations/0001_create_notes.sql')).toContain('enable row level security')
    expect(vfs.read('/supabase/migrations/0001_create_notes.sql')).toContain('supabase_realtime')
    expect(vfs.read('/supabase/seed.sql')).toContain('insert into public."notes"')

    const second = await executeToolCall(call('generate_migration', { name: 'more notes', tables }), deps)
    expect(second.ok).toBe(true)
    expect(second.path).toBe('/supabase/migrations/0002_more_notes.sql')
  })
})
