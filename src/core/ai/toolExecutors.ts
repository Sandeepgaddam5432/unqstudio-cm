/**
 * v3.7 real tool executors for the 12 `TOOL_SPECS` — pure, dependency-injected and lock-aware.
 * Reads run against the VFS; mutations route through `applyOp` (AI locks ⇒ `skipped-locked`); `verify_project` and
 * `inspect_preview` call injected ports (esbuild-wasm build, the lazy TypeScript worker, the preview bridge) so the same
 * code runs against the real app and against scripted fakes in unit tests. `executeToolCalls` batches read-only calls in
 * parallel and runs mutations sequentially in call order.
 */
import { applyOp as realApplyOp, type OpResult } from './apply'
import { buildSymbolGraph, type SymbolKind } from './repoMap'
import { resolveExports, usedBy } from './projectBrain'
import { formatObservation, type PreviewObservation } from '@/core/runtime/previewAudit'
import { formatTsDiagnostics, summarizeTs, type TsDiagnostic } from '@/core/runtime/tsCheck'
import { normalizePath, type VirtualFileSystem } from '@/core/vfs/vfs'
import { partitionCalls, toolSpec, validateToolArgs, type ToolCall } from './tools'

export interface BuildPort { ok: boolean; ms: number; errors: { message: string; file?: string; line?: number }[] }
export interface TypecheckPort { ok: boolean; diagnostics: TsDiagnostic[]; ms: number; skipped?: string }
export interface PreviewPort {
  observe: (observeMs: number) => Promise<PreviewObservation>
  /** `null` when the bridge cannot capture (unsupported / timed out). */
  screenshot?: () => Promise<string | null>
  /** Active model accepts images. */
  vision: boolean
  /** `flags.visualVerify` */
  visualVerify: boolean
}
export interface ToolExecDeps {
  vfs: VirtualFileSystem
  /** Override for tests; defaults to the real `applyOp`. */
  applyOp?: (vfs: VirtualFileSystem, op: 'create' | 'update' | 'patch' | 'delete', path: string, content?: string) => Promise<OpResult>
  build?: () => Promise<BuildPort>
  typecheck?: (files: Record<string, string>) => Promise<TypecheckPort>
  preview?: PreviewPort
  onAskUser?: (q: { question: string; options?: string[]; allowCustom?: boolean }) => Promise<string>
  onUpdateRules?: (r: { rule: string; section: string }) => Promise<string>
  isAborted?: () => boolean
}

export interface ToolResult {
  call: ToolCall
  ok: boolean
  /** Text sent back to the model. */
  content: string
  /** Short human label for the BuildActivityCard row. */
  label: string
  path?: string
  /** Data-URL screenshot (inspect_preview with vision). */
  image?: string
  /** File mutation outcome (mutating tools only). */
  edit?: 'applied' | 'skipped-locked' | 'failed'
  /** Structured result of `verify_project`. */
  verify?: { build: BuildPort | null; ts: TypecheckPort | null }
  /** Structured result of `inspect_preview`. */
  observation?: PreviewObservation
  screenshot?: 'attached' | 'skipped' | 'unsupported'
}

const READ_CAP = 12_000
const MAX_MATCHES = 60
/** Split into lines; a trailing newline does not create a phantom last line. */
const toLines = (s: string): string[] => { const l = s.split('\n'); if (l.length > 1 && l[l.length - 1] === '') l.pop(); return l }
const lineCount = (s: string) => (s === '' ? 0 : toLines(s).length)
const kb = (n: number) => (n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1)} KB`)
const str = (v: unknown) => (typeof v === 'string' ? v : '')
const int = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.trunc(v) : undefined)
const ok = (call: ToolCall, label: string, content: string, extra: Partial<ToolResult> = {}): ToolResult => ({ call, ok: true, label, content, ...extra })
const fail = (call: ToolCall, label: string, content: string, extra: Partial<ToolResult> = {}): ToolResult => ({ call, ok: false, label, content, ...extra })

const globToRegex = (glob: string): RegExp => new RegExp('^' + glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\u0000/g, '.*') + '$')

/** Regex search with a safe literal fallback when the pattern does not compile. */
export function safeRegex(pattern: string, caseSensitive = false): RegExp {
  const flags = caseSensitive ? '' : 'i'
  try { return new RegExp(pattern, flags) } catch { return new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags) }
}

const visibleFiles = (vfs: VirtualFileSystem) => vfs.paths().filter((p) => !p.endsWith('/.keep'))

function listFiles(call: ToolCall, d: ToolExecDeps): ToolResult {
  const rows = visibleFiles(d.vfs).map((p) => {
    const content = d.vfs.getRecord(p)?.content ?? ''
    return `${p}  (${lineCount(content)} lines, ${kb(content.length)})${d.vfs.isLocked(p) ? ' [LOCKED]' : ''}`
  })
  return ok(call, `Listing files (${rows.length})`, rows.length ? rows.join('\n') : '(project is empty)')
}

function readFile(call: ToolCall, d: ToolExecDeps): ToolResult {
  const path = normalizePath(str(call.args.path))
  const src = d.vfs.read(path)
  if (src === undefined) {
    const base = path.split('/').pop()!.toLowerCase()
    const near = visibleFiles(d.vfs).filter((p) => p.toLowerCase().includes(base) || base.includes(p.split('/').pop()!.toLowerCase())).slice(0, 5)
    return fail(call, `Reading ${path}`, `read_file ${path}: FILE NOT FOUND${near.length ? `. Similar paths: ${near.join(', ')}` : '. Use list_files to see what exists.'}`, { path })
  }
  const lines = toLines(src)
  const s = int(call.args.startLine), e = int(call.args.endLine)
  const from = Math.min(Math.max(1, s ?? 1), lines.length)
  const to = Math.min(lines.length, Math.max(from, e ?? lines.length))
  const sliced = s !== undefined || e !== undefined
  const width = String(to).length
  let body = lines.slice(from - 1, to).map((l, i) => `${String(from + i).padStart(width)}| ${l}`).join('\n')
  let note = ''
  if (body.length > READ_CAP) { body = body.slice(0, READ_CAP); note = '\n…truncated — request a narrower startLine/endLine range.' }
  return ok(call, `Reading ${path}${sliced ? `:${from}-${to}` : ''}`, `${path} (lines ${from}-${to} of ${lines.length})${d.vfs.isLocked(path) ? ' [LOCKED]' : ''}\n${body}${note}`, { path })
}

function grepSearch(call: ToolCall, d: ToolExecDeps): ToolResult {
  const pattern = str(call.args.pattern)
  const re = safeRegex(pattern, call.args.caseSensitive === true)
  const glob = str(call.args.glob)
  const g = glob ? globToRegex(glob) : null
  const hits: string[] = []
  let total = 0
  for (const [path, src] of Object.entries(d.vfs.textFiles())) {
    if (g && !g.test(path)) continue
    const lines = toLines(src)
    for (let i = 0; i < lines.length; i++) {
      if (!re.test(lines[i]!)) continue
      total++
      if (hits.length < MAX_MATCHES) hits.push(`${path}:${i + 1}:${lines[i]!.trim().slice(0, 160)}`)
    }
  }
  const more = total > hits.length ? `\n… ${total - hits.length} more match(es) — narrow the pattern or add a glob.` : ''
  return ok(call, `Searching “${pattern}” (${total})`, hits.length ? hits.join('\n') + more : '(no matches)')
}

const KIND_MAP: Record<string, SymbolKind[]> = {
  component: ['component'], hook: ['hook'], function: ['function'], type: ['type', 'interface', 'enum'], store: ['store'],
}

function findSymbols(call: ToolCall, d: ToolExecDeps): ToolResult {
  const q = str(call.args.query).toLowerCase()
  const kind = str(call.args.kind) || 'any'
  const files = d.vfs.textFiles()
  const graph = buildSymbolGraph(Object.entries(files).map(([path, content]) => ({ path, content })))
  const exportsOf = resolveExports(files)
  const importers = usedBy(files)
  const out: string[] = []
  for (const f of graph.files) {
    for (const s of f.exports) {
      if (!s.name.toLowerCase().includes(q)) continue
      if (kind === 'route') { if (!/\/(pages|routes|app)\//.test(f.path)) continue } else if (kind !== 'any' && !(KIND_MAP[kind] ?? []).includes(s.kind)) continue
      const via = [...exportsOf.entries()].filter(([p, names]) => p !== f.path && names.has(s.name)).map(([p]) => p)
      const by = importers.get(f.path) ?? graph.usedBy[f.path] ?? []
      out.push(`${s.name} (${s.kind}) — ${f.path}${s.props ? `\n  props: ${s.props}` : ''}${via.length ? `\n  re-exported by: ${via.join(', ')}` : ''}${by.length ? `\n  usedBy: ${by.join(', ')}` : '\n  usedBy: (no importers)'}`)
    }
    if (out.length >= 25) break
  }
  return ok(call, `Finding symbols “${q}” (${out.length})`, out.length ? out.join('\n') : `(no exported symbol matches “${q}”${kind !== 'any' ? ` of kind ${kind}` : ''})`)
}

async function mutate(call: ToolCall, d: ToolExecDeps): Promise<ToolResult> {
  const path = normalizePath(str(call.args.path))
  const apply = d.applyOp ?? realApplyOp
  const exists = d.vfs.has(path)
  let op: 'create' | 'update' | 'patch' | 'delete'
  let content = ''
  switch (call.name) {
    case 'create_file': op = 'create'; content = str(call.args.content); break
    case 'update_file':
      if (!exists) return fail(call, `Failed ${path}`, `update_file ${path}: file does not exist — use create_file.`, { path, edit: 'failed' })
      op = 'update'; content = str(call.args.content); break
    case 'patch_file': op = 'patch'; content = str(call.args.patch); break
    default: op = 'delete'
  }
  const r = await apply(d.vfs, op, path, content)
  const verb = op === 'create' ? (exists ? 'Overwrote' : 'Created') : op === 'delete' ? 'Deleted' : op === 'patch' ? 'Patched' : 'Updated'
  if (r.status === 'applied') return ok(call, `${verb} ${path}`, `${verb} ${path}${op === 'delete' ? '' : ` (+${r.added} −${r.removed})`}${r.detail ? ` — ${r.detail}` : ''}`, { path, edit: 'applied' })
  if (r.status === 'skipped-locked') return fail(call, `Skipped locked ${path}`, `EDIT REJECTED: ${path} is LOCKED and cannot be modified. Do not retry; work around it.`, { path, edit: 'skipped-locked' })
  return fail(call, `Failed ${path}`, `EDIT FAILED for ${path}: ${r.detail ?? 'unknown error'}`, { path, edit: 'failed' })
}

async function verifyProject(call: ToolCall, d: ToolExecDeps): Promise<ToolResult> {
  const wantTs = call.args.typecheck !== false
  const build = d.build ? await d.build() : null
  const ts = wantTs && d.typecheck ? await d.typecheck(d.vfs.textFiles()) : null
  const parts: string[] = []
  parts.push(!build ? 'Build: not available in this environment.' : build.ok ? `Build: OK (${build.ms}ms)` : `Build FAILED (${build.errors.length} error${build.errors.length === 1 ? '' : 's'}):\n${build.errors.slice(0, 10).map((e) => `- ${e.file ? `${e.file}${e.line ? ':' + e.line : ''} ` : ''}${e.message.split('\n')[0]}`).join('\n')}`)
  parts.push(!wantTs ? 'TypeScript: skipped (typecheck=false).' : !ts ? 'TypeScript: not available in this environment.' : ts.skipped ? `TypeScript: skipped (${ts.skipped}).` : `${formatTsDiagnostics(ts.diagnostics)} (${ts.ms}ms)`)
  const tsErrors = ts && !ts.skipped ? summarizeTs(ts.diagnostics).errors : 0
  const buildErrors = build && !build.ok ? build.errors.length : 0
  const good = buildErrors === 0 && (build?.ok ?? true) && tsErrors === 0
  const n = buildErrors + tsErrors
  return { call, ok: good, label: good ? 'Project verified — build + TypeScript green' : `Verify failed (${n} issue${n === 1 ? '' : 's'})`, content: parts.join('\n'), verify: { build, ts } }
}

async function inspectPreview(call: ToolCall, d: ToolExecDeps): Promise<ToolResult> {
  const p = d.preview
  if (!p) return fail(call, 'Preview unavailable', 'inspect_preview: no live preview is mounted (open the Preview tab). Skipping visual verification.')
  const ms = Math.min(10_000, Math.max(0, int(call.args.observeMs) ?? 4000))
  const obs = await p.observe(ms)
  let shot: 'attached' | 'skipped' | 'unsupported' = 'skipped'
  let image: string | undefined
  if (call.args.screenshot !== false && p.visualVerify) {
    if (!p.vision) shot = 'unsupported'
    else { image = (await p.screenshot?.()) ?? undefined; shot = image ? 'attached' : 'skipped' }
  }
  const bad = obs.consoleErrors.length + obs.failedNetwork.length + obs.findings.filter((f) => f.severity === 'error').length
  return { call, ok: bad === 0, label: bad === 0 ? 'Preview inspected — clean' : `Preview inspected — ${bad} issue${bad === 1 ? '' : 's'}`, content: formatObservation(obs, shot), image, observation: obs, screenshot: shot }
}

async function askUser(call: ToolCall, d: ToolExecDeps): Promise<ToolResult> {
  const question = str(call.args.question)
  if (!d.onAskUser) return fail(call, 'Question not shown', 'ask_user is not available in this UI yet (interactive question cards ship in a later release). The user was NOT asked. Proceed with the most reasonable assumption and state it explicitly.')
  const options = Array.isArray(call.args.options) ? (call.args.options as unknown[]).map(String) : undefined
  const answer = await d.onAskUser({ question, options, allowCustom: call.args.allowCustom !== false })
  return ok(call, `Asked: ${question.slice(0, 60)}`, `User answered: ${answer}`)
}

async function updateRules(call: ToolCall, d: ToolExecDeps): Promise<ToolResult> {
  const rule = str(call.args.rule)
  if (!d.onUpdateRules) return fail(call, 'Rule not saved', 'update_rules is not available in this UI yet (project rules editing ships in a later release). The rule was NOT saved.')
  const note = await d.onUpdateRules({ rule, section: str(call.args.section) || 'Conventions' })
  return ok(call, 'Saved project rule', note)
}

export async function executeToolCall(call: ToolCall, d: ToolExecDeps): Promise<ToolResult> {
  const bad = validateToolArgs(call)
  if (bad) return fail(call, `Invalid ${call.name} call`, `TOOL ARGUMENT ERROR: ${bad}`)
  if (d.isAborted?.()) return fail(call, 'Aborted', 'Aborted by the user.')
  try {
    switch (call.name) {
      case 'list_files': return listFiles(call, d)
      case 'read_file': return readFile(call, d)
      case 'grep_search': return grepSearch(call, d)
      case 'find_symbols': return findSymbols(call, d)
      case 'create_file': case 'update_file': case 'patch_file': case 'delete_file': return await mutate(call, d)
      case 'verify_project': return await verifyProject(call, d)
      case 'inspect_preview': return await inspectPreview(call, d)
      case 'ask_user': return await askUser(call, d)
      case 'update_rules': return await updateRules(call, d)
      default: return fail(call, `Unknown tool ${call.name}`, `Unknown tool "${call.name}".`)
    }
  } catch (e) {
    return fail(call, `${call.name} failed`, `${call.name} threw: ${e instanceof Error ? e.message : String(e)}`)
  }
}

/**
 * Read-only calls (`partitionCalls().parallel`) run concurrently via `Promise.all`; mutating calls then run sequentially in
 * call order. Results come back in the ORIGINAL call order so tool-result messages stay aligned with the assistant message.
 */
export async function executeToolCalls(calls: ToolCall[], d: ToolExecDeps): Promise<ToolResult[]> {
  const { parallel, sequential } = partitionCalls(calls)
  const byCall = new Map<ToolCall, ToolResult>()
  const reads = await Promise.all(parallel.map((c) => executeToolCall(c, d)))
  parallel.forEach((c, i) => byCall.set(c, reads[i]!))
  for (const c of sequential) byCall.set(c, await executeToolCall(c, d))
  return calls.map((c) => byCall.get(c) ?? fail(c, `Unknown tool ${c.name}`, `Unknown tool "${c.name}".`))
}

export const isReadOnlyCall = (c: ToolCall) => toolSpec(c.name)?.readOnly === true
