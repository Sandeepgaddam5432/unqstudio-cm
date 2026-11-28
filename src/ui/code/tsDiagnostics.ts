/**
 * v3.7 CodeMirror 6 inline TypeScript diagnostics — native `StateField` + `Decoration.mark` (wavy underline) + gutter marker +
 * `hoverTooltip` (`TS<code>: <message>`), so the bundle stays minimal (no @codemirror/lint). Debounced (~600 ms) real
 * `typecheckProject` calls with stale-request cancellation: rapid typing can never show outdated errors.
 */
import { StateEffect, StateField, type Extension } from '@codemirror/state'
import { Decoration, EditorView, GutterMarker, ViewPlugin, gutter, hoverTooltip, type DecorationSet } from '@codemirror/view'
import { TS_CHECK_EXTS, type TsDiagnostic } from '@/core/runtime/tsCheck'
import type { TypecheckResult } from '@/core/runtime/typecheck'

export interface EditorDiagnostic { from: number; to: number; line: number; col: number; code: number; message: string; severity: 'error' | 'warning' }

/** Map `{line, col}` diagnostics of ONE file onto document offsets (underline the identifier at the position, else 1 char / to line end). */
export function mapDiagnostics(text: string, path: string, diags: TsDiagnostic[]): EditorDiagnostic[] {
  const lines = text.split('\n')
  const starts: number[] = []
  let o = 0
  for (const l of lines) { starts.push(o); o += l.length + 1 }
  const out: EditorDiagnostic[] = []
  for (const d of diags) {
    if (d.file !== path || d.severity === 'suggestion') continue
    const li = Math.min(Math.max(d.line, 1), lines.length) - 1
    const lineText = lines[li] ?? ''
    const col0 = Math.min(Math.max(d.col - 1, 0), lineText.length)
    const word = /^[\w$]+/.exec(lineText.slice(col0))
    const len = word ? word[0].length : Math.max(1, Math.min(1, lineText.length - col0))
    const from = starts[li]! + col0
    out.push({ from, to: Math.min(starts[li]! + lineText.length, from + len) || from, line: li + 1, col: col0 + 1, code: d.code, message: d.message.split('\n')[0] ?? d.message, severity: d.severity === 'warning' ? 'warning' : 'error' })
  }
  return out.sort((a, b) => a.from - b.from)
}

/** Debounce + stale cancellation: only the result of the LATEST `schedule()` is applied; earlier in-flight results are dropped. */
export function createTsScheduler<T>(o: { delay?: number; run: () => Promise<T>; apply: (r: T) => void; onPending?: () => void }) {
  let seq = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  return {
    schedule() {
      seq++
      o.onPending?.()
      clearTimeout(timer)
      timer = setTimeout(() => { const mine = seq; void o.run().then((r) => { if (mine === seq) o.apply(r) }, () => { /* ignore: worker unavailable */ }) }, o.delay ?? 600)
    },
    cancel() { seq++; clearTimeout(timer) },
  }
}

/** Surrounding lines (±3) of a diagnostic for the "Fix with AI" prompt. */
export function fixPrompt(path: string, text: string, diags: EditorDiagnostic[], limit = 5): string {
  const lines = text.split('\n')
  return `Fix these TypeScript errors in ${path}:\n\n` + diags.filter((d) => d.severity === 'error').slice(0, limit).map((d) => {
    const a = Math.max(1, d.line - 3), b = Math.min(lines.length, d.line + 3)
    const ctx = lines.slice(a - 1, b).map((l, i) => `${String(a + i).padStart(4)}${a + i === d.line ? ' ▶' : '  '}| ${l}`).join('\n')
    return `${path}:${d.line}:${d.col} — TS${d.code}: ${d.message}\n${ctx}`
  }).join('\n\n')
}

const setDiagnostics = StateEffect.define<EditorDiagnostic[]>()
interface Field { list: EditorDiagnostic[]; deco: DecorationSet }
const field = StateField.define<Field>({
  create: () => ({ list: [], deco: Decoration.none }),
  update(v, tr) {
    for (const e of tr.effects) if (e.is(setDiagnostics)) {
      const list = e.value.filter((d) => d.from <= tr.state.doc.length)
      return { list, deco: Decoration.set(list.filter((d) => d.to > d.from).map((d) => Decoration.mark({ class: d.severity === 'error' ? 'cm-ts-error' : 'cm-ts-warn', attributes: { 'data-ts-code': String(d.code) } }).range(d.from, d.to)), true) }
    }
    if (!tr.docChanged) return v
    return { list: v.list.map((d) => ({ ...d, from: tr.changes.mapPos(d.from), to: tr.changes.mapPos(d.to) })), deco: v.deco.map(tr.changes) }
  },
  provide: (f) => EditorView.decorations.from(f, (v) => v.deco),
})

class Dot extends GutterMarker {
  constructor(readonly sev: 'error' | 'warning') { super() }
  toDOM() { const e = document.createElement('span'); e.className = `cm-ts-dot cm-ts-dot-${this.sev}`; e.textContent = '●'; e.setAttribute('data-ts-gutter', this.sev); return e }
}

const tsTheme = EditorView.baseTheme({
  '.cm-ts-error': { textDecoration: 'underline wavy var(--c-danger, #dc2626)', textUnderlineOffset: '3px' },
  '.cm-ts-warn': { textDecoration: 'underline wavy var(--c-warn, #d97706)', textUnderlineOffset: '3px' },
  '.cm-ts-gutter': { width: '12px' },
  '.cm-ts-dot': { fontSize: '8px', lineHeight: '1', color: 'var(--c-danger, #dc2626)' },
  '.cm-ts-dot-warning': { color: 'var(--c-warn, #d97706)' },
  '.cm-ts-tip': { padding: '4px 8px', fontSize: '12px', maxWidth: '420px', whiteSpace: 'pre-wrap' },
})

export interface TsDiagnosticsOptions {
  path: string
  getFiles: () => Record<string, string>
  check: (files: Record<string, string>) => Promise<TypecheckResult>
  onResult?: (r: { diagnostics: EditorDiagnostic[]; skipped?: string; ms: number }) => void
  onPending?: () => void
  delay?: number
}

/** The extension: empty for non-TypeScript files. */
export function tsDiagnostics(o: TsDiagnosticsOptions): Extension {
  if (!TS_CHECK_EXTS.test(o.path)) return []
  const plugin = ViewPlugin.fromClass(class {
    private sched
    constructor(private view: EditorView) {
      this.sched = createTsScheduler<{ r: TypecheckResult; doc: string }>({
        delay: o.delay,
        onPending: o.onPending,
        run: async () => { const doc = this.view.state.doc.toString(); return { r: await o.check({ ...o.getFiles(), [o.path]: doc }), doc } },
        apply: ({ r, doc }) => {
          if (this.view.state.doc.toString() !== doc) return // edited while the check ran → stale
          const diagnostics = r.skipped ? [] : mapDiagnostics(doc, o.path, r.diagnostics)
          this.view.dispatch({ effects: setDiagnostics.of(diagnostics) })
          o.onResult?.({ diagnostics, skipped: r.skipped, ms: r.ms })
        },
      })
      this.sched.schedule()
    }
    update(u: { docChanged: boolean }) { if (u.docChanged) this.sched.schedule() }
    destroy() { this.sched.cancel() }
  })
  return [
    field, plugin, tsTheme,
    gutter({
      class: 'cm-ts-gutter',
      lineMarker: (view, line) => { const d = view.state.field(field).list.find((x) => x.from >= line.from && x.from <= line.to); return d ? new Dot(d.severity) : null },
      initialSpacer: () => new Dot('error'),
    }),
    hoverTooltip((view, pos) => {
      const d = view.state.field(field).list.find((x) => pos >= x.from && pos <= Math.max(x.to, x.from + 1))
      if (!d) return null
      return { pos: d.from, end: Math.max(d.to, d.from + 1), above: true, create: () => { const dom = document.createElement('div'); dom.className = 'cm-ts-tip'; dom.setAttribute('data-ts-tooltip', ''); dom.textContent = `TS${d.code}: ${d.message}`; return { dom } } }
    }, { hoverTime: 150 }),
  ]
}
