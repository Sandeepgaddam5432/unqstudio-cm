/**
 * Real tool executors for the 19 `TOOL_SPECS` — pure, dependency-injected and lock-aware.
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
import { addDependency, esmWarmUrl, removeDependency, searchNpm } from '@/core/runtime/npmSearch'
import { auditProjectA11y, formatA11yReport } from '@/core/runtime/a11yChecks'
import { formatLeaks, publishBlockers, scanFiles } from '@/core/security/leakScanner'
import { generateSeedSql, generateSql, isDestructiveSql, migrationPath, validateModel, type SchemaModel, type Table } from '@/services/supabase/erd'
import { normalizePath, type VirtualFileSystem } from '@/core/vfs/vfs'
import { partitionCalls, toolSpec, validateToolArgs, type ToolCall } from './tools'
import { appendProjectRule, PROJECT_RULES_MAX, PROJECT_RULES_PATH, PROJECT_RULE_SECTIONS } from './projectRules'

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
  /** Override fetch for deterministic npm registry tests; defaults to global `fetch`. */
  fetchImpl?: typeof fetch
  signal?: AbortSignal
  onAskUser?: (q: { question: string; options?: string[]; allowCustom?: boolean }, signal?: AbortSignal) => Promise<string>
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
  /** Mutation details, used to add tool-driven edits to the project timeline. */
  added?: number
  removed?: number
  before?: string
  after?: string
  detail?: string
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
  if (r.status === 'applied') return ok(call, `${verb} ${path}`, `${verb} ${path}${op === 'delete' ? '' : ` (+${r.added} −${r.removed})`}${r.detail ? ` — ${r.detail}` : ''}`, { path, edit: 'applied', added: r.added, removed: r.removed, before: r.before, after: r.after })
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
  const question = str(call.args.question).trim().slice(0, 1000)
  if (!question) return fail(call, 'Question not shown', 'ask_user needs a non-empty question.')
  if (!d.onAskUser) return fail(call, 'Question not shown', 'ask_user is not available in this UI. The user was NOT asked; proceed with the safest reasonable assumption and state it explicitly.')
  const options = Array.isArray(call.args.options)
    ? [...new Set((call.args.options as unknown[]).filter((x): x is string => typeof x === 'string').map((x) => x.trim().slice(0, 160)).filter(Boolean))].slice(0, 5)
    : []
  const allowCustom = call.args.allowCustom !== false
  if (!allowCustom && options.length < 2) return fail(call, 'Question not shown', 'ask_user needs at least two options when custom answers are disabled.')
  const answer = await d.onAskUser({ question, options, allowCustom }, d.signal)
  return ok(call, `Asked: ${question.slice(0, 60)}`, `User answered: ${answer || 'No answer was provided; continue with the safest reasonable default and explain it.'}`)
}

async function updateRules(call: ToolCall, d: ToolExecDeps): Promise<ToolResult> {
  const rule = str(call.args.rule)
  const sectionArg = str(call.args.section)
  const section = PROJECT_RULE_SECTIONS.includes(sectionArg as typeof PROJECT_RULE_SECTIONS[number]) ? sectionArg : 'Conventions'
  const record = d.vfs.getRecord(PROJECT_RULES_PATH)
  if (record && record.encoding !== 'utf8') return fail(call, 'Project rule not saved', `${PROJECT_RULES_PATH} is not a text file.`, { path: PROJECT_RULES_PATH, edit: 'failed' })
  const current = record?.content ?? d.vfs.meta.knowledge ?? ''
  let next: string
  try { next = appendProjectRule(current, rule, section) } catch (e) {
    return fail(call, 'Project rule not saved', e instanceof Error ? e.message : String(e), { path: PROJECT_RULES_PATH, edit: 'failed' })
  }
  if (next === current) return ok(call, 'Project rule already exists', `That rule is already in ${PROJECT_RULES_PATH}.`, { path: PROJECT_RULES_PATH })

  const previousKnowledge = d.vfs.meta.knowledge
  d.vfs.meta.knowledge = next.slice(0, PROJECT_RULES_MAX)
  const apply = d.applyOp ?? realApplyOp
  const restoreFailedWrite = async () => {
    d.vfs.meta.knowledge = previousKnowledge
    try {
      const written = d.vfs.read(PROJECT_RULES_PATH)
      if (record && written !== record.content) await d.vfs.write(PROJECT_RULES_PATH, record.content, { actor: 'system', encoding: 'utf8' })
      else if (!record && written !== undefined) await d.vfs.remove(PROJECT_RULES_PATH, { actor: 'system' })
    } catch { /* retain the best in-memory rollback even if the storage adapter is still failing */ }
  }
  let result: Awaited<ReturnType<typeof realApplyOp>>
  try { result = await apply(d.vfs, record ? 'update' : 'create', PROJECT_RULES_PATH, next) } catch (e) {
    await restoreFailedWrite()
    return fail(call, 'Project rule not saved', e instanceof Error ? e.message : String(e), { path: PROJECT_RULES_PATH, edit: 'failed' })
  }
  if (result.status !== 'applied') {
    await restoreFailedWrite()
    const edit = result.status === 'skipped-locked' ? 'skipped-locked' : 'failed'
    return fail(call, 'Project rule not saved', result.detail ?? 'Could not write the project rules file.', { path: PROJECT_RULES_PATH, edit, detail: result.detail })
  }
  return ok(call, 'Saved project rule', `Saved in ${PROJECT_RULES_PATH} under ${section} (+${result.added} −${result.removed}).`, {
    path: PROJECT_RULES_PATH, edit: 'applied', added: result.added, removed: result.removed,
    before: result.before, after: result.after, detail: `Project rule · ${section}`,
  })
}

async function searchNpmTool(call: ToolCall, d: ToolExecDeps): Promise<ToolResult> {
  const query = str(call.args.query).trim()
  if (query.length < 2) return fail(call, 'npm search query too short', 'search_npm requires at least 2 characters.')
  const size = Math.min(25, Math.max(1, int(call.args.size) ?? 8))
  const pkgs = (await searchNpm(query, d.fetchImpl ?? fetch, d.signal)).slice(0, size)
  if (!pkgs.length) return ok(call, `npm search “${query}” (0)`, `(no npm packages matched "${query}")`)
  const rows = pkgs.map((p) => `- ${p.name}@${p.version}${p.description ? ` — ${p.description.slice(0, 120)}` : ''}`)
  return ok(call, `npm search “${query}” (${pkgs.length})`, rows.join('\n'))
}

async function installPackageTool(call: ToolCall, d: ToolExecDeps): Promise<ToolResult> {
  const name = str(call.args.name).trim()
  const version = str(call.args.version).trim() || 'latest'
  const dev = call.args.dev === true
  const pkgPath = '/package.json'
  const exists = d.vfs.has(pkgPath)
  const current = d.vfs.read(pkgPath) ?? '{}'
  let next: string
  try { next = addDependency(current, name, version, dev) } catch (e) {
    return fail(call, `Invalid package ${name}`, e instanceof Error ? e.message : String(e), { path: pkgPath, edit: 'failed' })
  }
  const apply = d.applyOp ?? realApplyOp
  const r = await apply(d.vfs, exists ? 'update' : 'create', pkgPath, next)
  if (r.status === 'applied') {
    const warm = esmWarmUrl(name, version)
    return ok(call, `Installed ${name}@${version}`, `Added ${name} (${version}) to ${dev ? 'devDependencies' : 'dependencies'} in ${pkgPath} (+${r.added} −${r.removed}). ESM URL: ${warm}`, {
      path: pkgPath, edit: 'applied', added: r.added, removed: r.removed, before: r.before, after: r.after, detail: `Install ${name}@${version}`,
    })
  }
  if (r.status === 'skipped-locked') return fail(call, `Skipped locked ${pkgPath}`, `EDIT REJECTED: ${pkgPath} is LOCKED and cannot be modified.`, { path: pkgPath, edit: 'skipped-locked' })
  return fail(call, `Failed to install ${name}`, r.detail ?? 'Could not update /package.json.', { path: pkgPath, edit: 'failed' })
}

async function removePackageTool(call: ToolCall, d: ToolExecDeps): Promise<ToolResult> {
  const name = str(call.args.name).trim()
  const pkgPath = '/package.json'
  const current = d.vfs.read(pkgPath)
  if (!current) return fail(call, `No /package.json`, `Cannot remove ${name}: ${pkgPath} does not exist.`, { path: pkgPath, edit: 'failed' })
  let next: string
  try { next = removeDependency(current, name) } catch (e) {
    return fail(call, `Failed to parse ${pkgPath}`, e instanceof Error ? e.message : String(e), { path: pkgPath, edit: 'failed' })
  }
  if (next === current || next.trim() === current.trim()) {
    return ok(call, `${name} not installed`, `${name} was not listed in ${pkgPath}.`, { path: pkgPath })
  }
  const apply = d.applyOp ?? realApplyOp
  const r = await apply(d.vfs, 'update', pkgPath, next)
  if (r.status === 'applied') {
    return ok(call, `Removed ${name}`, `Removed ${name} from ${pkgPath} (+${r.added} −${r.removed}).`, {
      path: pkgPath, edit: 'applied', added: r.added, removed: r.removed, before: r.before, after: r.after, detail: `Remove ${name}`,
    })
  }
  if (r.status === 'skipped-locked') return fail(call, `Skipped locked ${pkgPath}`, `EDIT REJECTED: ${pkgPath} is LOCKED and cannot be modified.`, { path: pkgPath, edit: 'skipped-locked' })
  return fail(call, `Failed to remove ${name}`, r.detail ?? 'Could not update /package.json.', { path: pkgPath, edit: 'failed' })
}

function scanSecretsTool(call: ToolCall, d: ToolExecDeps): ToolResult {
  const findings = scanFiles(d.vfs.textFiles())
  const blockers = publishBlockers(findings)
  if (!findings.length) return ok(call, 'Secret scan — clean', 'Secret scan clean: 0 leaks or risky env variables found.')
  const summary = `Secret scan found ${findings.length} issue${findings.length === 1 ? '' : 's'} (${blockers.length} publish blocker${blockers.length === 1 ? '' : 's'}):\n${formatLeaks(findings)}`
  return blockers.length
    ? fail(call, `Secret scan — ${blockers.length} blocker${blockers.length === 1 ? '' : 's'}`, summary)
    : ok(call, `Secret scan — ${findings.length} warning${findings.length === 1 ? '' : 's'}`, summary)
}

function auditA11yTool(call: ToolCall, d: ToolExecDeps): ToolResult {
  const report = auditProjectA11y(d.vfs.textFiles())
  const text = formatA11yReport(report)
  const label = report.errors
    ? `A11y audit — ${report.score}/100 (${report.errors} error${report.errors === 1 ? '' : 's'})`
    : `A11y audit — ${report.score}/100`
  return { call, ok: report.errors === 0, label, content: text }
}

async function createCheckpointTool(call: ToolCall, d: ToolExecDeps): Promise<ToolResult> {
  const label = str(call.args.label).trim().slice(0, 120)
  if (!label) return fail(call, 'Checkpoint label missing', 'create_checkpoint requires a non-empty label.')
  const cp = await d.vfs.checkpoint(label, 'manual')
  return ok(call, `Checkpoint saved: ${label}`, `Saved checkpoint "${cp.label}" (${cp.fileCount} files).`)
}

async function generateMigrationTool(call: ToolCall, d: ToolExecDeps): Promise<ToolResult> {
  const name = str(call.args.name).trim()
  const rawTables = call.args.tables
  if (!Array.isArray(rawTables) || rawTables.length === 0) {
    return fail(call, 'Invalid schema', 'generate_migration requires a non-empty tables array.')
  }
  const model: SchemaModel = { tables: rawTables as Table[] }
  const errs = validateModel(model)
  if (errs.length) {
    return fail(call, 'Schema validation failed', `Schema validation errors:\n${errs.map((e) => `- ${e}`).join('\n')}`)
  }
  const sql = generateSql(model)
  if (isDestructiveSql(sql)) {
    return fail(call, 'Blocked destructive SQL', 'Generated SQL contains destructive statements (DROP/TRUNCATE/unbounded DELETE) and was not written automatically.')
  }
  const existingNums = d.vfs.paths()
    .map((p) => /^\/supabase\/migrations\/(\d+)_/.exec(p)?.[1])
    .filter((x): x is string => Boolean(x))
    .map((x) => Number.parseInt(x, 10))
  const nextNum = (existingNums.length ? Math.max(...existingNums) : 0) + 1
  const migPath = migrationPath(nextNum, name)
  const apply = d.applyOp ?? realApplyOp
  const r = await apply(d.vfs, d.vfs.has(migPath) ? 'update' : 'create', migPath, sql)
  if (r.status === 'skipped-locked') {
    return fail(call, `Skipped locked ${migPath}`, `EDIT REJECTED: ${migPath} is LOCKED.`, { path: migPath, edit: 'skipped-locked' })
  }
  if (r.status !== 'applied') {
    return fail(call, `Failed to write ${migPath}`, r.detail ?? 'Could not write migration file.', { path: migPath, edit: 'failed' })
  }
  let seedNote = ''
  if (call.args.includeSeed === true) {
    const seedRows = Math.min(20, Math.max(1, int(call.args.seedRows) ?? 5))
    const seedSql = generateSeedSql(model, seedRows)
    const seedPath = '/supabase/seed.sql'
    const sr = await apply(d.vfs, d.vfs.has(seedPath) ? 'update' : 'create', seedPath, seedSql)
    seedNote = sr.status === 'applied' ? ` Also wrote ${seedPath} (${seedRows} rows/table).` : ` Warning: could not write ${seedPath} (${sr.status}).`
  }
  return ok(call, `Migration written: ${migPath}`, `Wrote ${migPath} (${model.tables.length} table${model.tables.length === 1 ? '' : 's'}, +${r.added} −${r.removed}).${seedNote}`, {
    path: migPath, edit: 'applied', added: r.added, removed: r.removed, before: r.before, after: r.after, detail: `Migration · ${name}`,
  })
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
      case 'search_npm': return await searchNpmTool(call, d)
      case 'install_package': return await installPackageTool(call, d)
      case 'remove_package': return await removePackageTool(call, d)
      case 'scan_secrets': return scanSecretsTool(call, d)
      case 'audit_a11y': return auditA11yTool(call, d)
      case 'create_checkpoint': return await createCheckpointTool(call, d)
      case 'generate_migration': return await generateMigrationTool(call, d)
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
