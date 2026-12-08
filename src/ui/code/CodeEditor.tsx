import { useEffect, useRef, useState } from 'react'
import { Sparkles, Wrench } from 'lucide-react'
import { Annotation, Compartment, EditorState, type Extension } from '@codemirror/state'
import { EditorView, drawSelection, dropCursor, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from '@codemirror/view'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { HighlightStyle, bracketMatching, foldGutter, foldKeymap, indentOnInput, syntaxHighlighting } from '@codemirror/language'
import { highlightSelectionMatches, searchKeymap } from '@codemirror/search'
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete'
import { javascript } from '@codemirror/lang-javascript'
import { css } from '@codemirror/lang-css'
import { html } from '@codemirror/lang-html'
import { json } from '@codemirror/lang-json'
import { markdown } from '@codemirror/lang-markdown'
import { tags as t } from '@lezer/highlight'
import { useWorkspace, type Reveal } from '@/store/workspace'
import { toast } from '@/store/toast'
import { expandToLines, surroundingContext } from '@/core/ai/inlineEdit'
import { InlineEditWidget, type InlineEditTarget } from './InlineEditWidget'
import { fixPrompt, tsDiagnostics, type EditorDiagnostic } from './tsDiagnostics'
import { TS_CHECK_EXTS } from '@/core/runtime/tsCheck'
import { typecheckProject } from '@/core/runtime/typecheck'
import { useChatBus } from '@/store/chatBus'
import { Button } from '@/ui/primitives'

const External = Annotation.define<boolean>()

function lang(path: string): Extension {
  if (/\.tsx$/.test(path)) return javascript({ jsx: true, typescript: true })
  if (/\.ts$/.test(path)) return javascript({ typescript: true })
  if (/\.(jsx|mjs|cjs)$/.test(path)) return javascript({ jsx: true })
  if (/\.js$/.test(path)) return javascript({ jsx: true })
  if (/\.css$/.test(path)) return css()
  if (/\.html?$/.test(path)) return html()
  if (/\.json$/.test(path)) return json()
  if (/\.mdx?$/.test(path)) return markdown()
  return []
}

const palette = (d: boolean) => ({
  keyword: d ? '#ff9e80' : '#c2410c', string: d ? '#a5d6a7' : '#15803d', number: d ? '#ffcc80' : '#b45309', comment: d ? '#71717a' : '#a1a1aa',
  fn: d ? '#90caf9' : '#1d4ed8', type: d ? '#80cbc4' : '#0f766e', tag: d ? '#f48fb1' : '#be123c', attr: d ? '#ffe082' : '#a16207',
})
const highlight = (d: boolean) => {
  const c = palette(d)
  return syntaxHighlighting(HighlightStyle.define([
    { tag: [t.keyword, t.modifier, t.operatorKeyword, t.controlKeyword], color: c.keyword },
    { tag: [t.string, t.special(t.string), t.regexp], color: c.string },
    { tag: [t.number, t.bool, t.null, t.atom], color: c.number },
    { tag: [t.comment, t.lineComment, t.blockComment], color: c.comment, fontStyle: 'italic' },
    { tag: [t.function(t.variableName), t.function(t.propertyName), t.definition(t.function(t.variableName))], color: c.fn },
    { tag: [t.typeName, t.className, t.namespace], color: c.type },
    { tag: [t.tagName, t.angleBracket], color: c.tag },
    { tag: [t.attributeName, t.propertyName], color: c.attr },
    { tag: t.heading, fontWeight: '600' },
    { tag: t.link, textDecoration: 'underline' },
  ]))
}

const base = EditorView.theme({
  '&': { color: 'var(--c-fg)', backgroundColor: 'transparent', height: '100%' },
  '.cm-content': { caretColor: 'var(--c-accent)', padding: '8px 0' },
  '.cm-gutters': { backgroundColor: 'transparent', color: 'var(--c-faint)', border: 'none' },
  '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--c-fg) 4%, transparent)' },
  '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--c-fg)' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': { backgroundColor: 'color-mix(in srgb, var(--c-accent) 26%, transparent) !important' },
  '.cm-cursor': { borderLeftColor: 'var(--c-accent)' },
  '.cm-panels': { backgroundColor: 'var(--c-panel)', color: 'var(--c-fg)', borderColor: 'var(--c-line)' },
  '.cm-panel input, .cm-panel button': { fontSize: '12px' },
  '.cm-searchMatch': { backgroundColor: 'color-mix(in srgb, var(--c-warn) 30%, transparent)' },
  '.cm-searchMatch-selected': { backgroundColor: 'color-mix(in srgb, var(--c-accent) 40%, transparent)' },
  '.cm-tooltip': { backgroundColor: 'var(--c-panel)', border: '1px solid var(--c-line)', borderRadius: '8px' },
  '.cm-foldPlaceholder': { backgroundColor: 'var(--c-subtle)', border: 'none', color: 'var(--c-muted)' },
})

interface Props {
  path: string
  value: string
  dark: boolean
  onChange: (doc: string) => void
  isDirty: () => boolean
  reveal: Reveal | null
}

export default function CodeEditor({ path, value, dark, onChange, isDirty, reveal }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const hl = useRef(new Compartment())
  const cb = useRef(onChange)
  cb.current = onChange
  const wrap = useRef<HTMLDivElement>(null)
  const [sel, setSel] = useState<{ left: number; top: number } | null>(null)
  const [inline, setInline] = useState<InlineEditTarget | null>(null)
  const [ts, setTs] = useState<{ state: 'idle' | 'checking' | 'done'; diags: EditorDiagnostic[]; skipped?: string; ms?: number }>({ state: 'idle', diags: [] })
  const openRef = useRef<(v: EditorView) => void>(() => {})
  openRef.current = (v: EditorView) => {
    const m = v.state.selection.main
    const doc = v.state.doc.toString()
    const r = expandToLines(doc, m.from, m.to)
    const c = v.coordsAtPos(r.from)
    const box = wrap.current?.getBoundingClientRect()
    if (!c || !box) return
    const ctx = surroundingContext(doc, r)
    setSel(null)
    setInline({ ...r, ...ctx, left: Math.max(8, Math.min(c.left - box.left, box.width - 488)), top: c.bottom - box.top + 6 })
  }

  useEffect(() => {
    const v = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(), highlightActiveLineGutter(), foldGutter(), history(), drawSelection(), dropCursor(), indentOnInput(), bracketMatching(), closeBrackets(),
          autocompletion(), highlightActiveLine(), highlightSelectionMatches(), EditorState.tabSize.of(2), EditorView.lineWrapping,
          // Cursor-style inline edit: Mod-i (current line or selection) and Mod-k (selection only — else the command palette keeps ⌘K).
          keymap.of([{ key: 'Mod-i', preventDefault: true, run: (v) => { openRef.current(v); return true } }]),
          EditorView.domEventHandlers({ keydown: (e, v) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !v.state.selection.main.empty) { e.preventDefault(); e.stopPropagation(); openRef.current(v); return true } return false } }),
          keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...searchKeymap, ...historyKeymap, ...foldKeymap, ...completionKeymap, indentWithTab]),
          lang(path), base, hl.current.of(highlight(dark)),
          tsDiagnostics({
            path, getFiles: () => useWorkspace.getState().vfs?.textFiles() ?? {}, check: (files) => typecheckProject(files),
            onPending: () => setTs((t) => ({ ...t, state: 'checking' })),
            onResult: (r) => setTs({ state: 'done', diags: r.diagnostics, skipped: r.skipped, ms: r.ms }),
          }),
          EditorView.updateListener.of((u) => {
            if (u.selectionSet || u.docChanged) {
              const m = u.state.selection.main
              const box = wrap.current?.getBoundingClientRect()
              const c = !m.empty && box ? u.view.coordsAtPos(m.to) : null
              setSel(c && box ? { left: Math.max(8, Math.min(c.left - box.left, box.width - 130)), top: Math.max(4, c.top - box.top - 30) } : null)
            }
          }),
          EditorView.updateListener.of((u) => { if (u.docChanged && !u.transactions.some((tr) => tr.annotation(External))) cb.current(u.state.doc.toString()) }),
        ],
      }),
    })
    view.current = v
    setTs({ state: 'idle', diags: [] })
    return () => { v.destroy(); view.current = null }
  }, [path])

  useEffect(() => {
    const v = view.current
    if (!v) return
    if (v.state.doc.toString() !== value && !isDirty()) {
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value }, annotations: External.of(true) })
    }
  }, [value])

  useEffect(() => { view.current?.dispatch({ effects: hl.current.reconfigure(highlight(dark)) }) }, [dark])

  useEffect(() => {
    const v = view.current
    if (!v || !reveal || reveal.path !== path) return
    const line = v.state.doc.line(Math.min(Math.max(1, reveal.line), v.state.doc.lines))
    const pos = Math.min(line.from + Math.max(0, reveal.col - 1), line.to)
    v.dispatch({ selection: { anchor: pos }, effects: EditorView.scrollIntoView(pos, { y: 'center' }) })
    v.focus()
  }, [reveal?.nonce, path])

  const accept = async (replacement: string) => {
    const v = view.current
    const t = inline
    if (!v || !t) return
    if (v.state.doc.sliceString(t.from, t.to) !== t.text) { toast.error('The selection changed', 'Run the edit again.'); return }
    const vfs = useWorkspace.getState().vfs
    if (vfs?.isLocked(path)) { toast.error('This file is locked', 'Unlock it before applying AI edits.'); return }
    try { await vfs?.checkpoint(`Inline AI edit · ${path.split('/').pop()}`, 'auto') } catch { /* checkpoint is best-effort */ }
    v.dispatch({ changes: { from: t.from, to: t.to, insert: replacement }, selection: { anchor: t.from + replacement.length }, scrollIntoView: true })
    setInline(null)
    v.focus()
    toast.success('Inline edit applied', 'Undo with ⌘Z or restore the checkpoint from History.')
  }

  return (
    <div ref={wrap} className="relative flex h-full flex-col overflow-hidden" data-code-editor-wrap>
      <div ref={host} className="min-h-0 flex-1 overflow-hidden" />
      {TS_CHECK_EXTS.test(path) && (() => {
        const errs = ts.diags.filter((d) => d.severity === 'error')
        return (
          <div data-ts-diagnostics data-ts-state={ts.state === 'checking' ? 'checking' : ts.skipped ? 'skipped' : errs.length ? 'errors' : 'clean'} role="status" aria-live="polite" className="flex min-h-[28px] min-w-0 shrink-0 items-center gap-2 border-t border-line bg-panel px-3 py-1 text-[11px]">
            {ts.state === 'checking' ? <span className="text-muted">Checking types…</span>
              : ts.skipped ? <span className="min-w-0 truncate text-muted">Type check skipped: {ts.skipped}</span>
              : errs.length ? <><span data-ts-count className="shrink-0 font-medium tabular-nums text-danger">{errs.length} type error{errs.length === 1 ? '' : 's'}</span><span className="min-w-0 flex-1 truncate text-muted">TS{errs[0]!.code}: {errs[0]!.message}</span>
                <Button size="xs" variant="accent" className="min-h-8 rounded-lg" data-ts-fix aria-label="Fix with AI" onClick={() => { useChatBus.getState().enqueue({ text: fixPrompt(path, view.current?.state.doc.toString() ?? value, ts.diags), mode: 'build' }); toast.info('Sent to chat', 'The type errors and surrounding lines were queued for the AI.') }}><Wrench size={11} />Fix with AI</Button></>
              : <span className="text-success" data-ts-count>No type errors</span>}
          </div>
        )
      })()}
      {sel && !inline && (
        <button onMouseDown={(e) => e.preventDefault()} onClick={() => view.current && openRef.current(view.current)} style={{ left: sel.left, top: sel.top }} data-testid="inline-edit-button"
          className="absolute z-10 flex h-8 items-center gap-1 rounded-lg border border-line bg-panel px-2.5 text-[11px] font-medium text-fg-secondary shadow-xs-surface transition-colors duration-150 hover:bg-subtle hover:text-fg">
          <Sparkles size={11} className="text-accent" />AI Edit (⌘K)
        </button>
      )}
      {inline && <InlineEditWidget path={path} target={inline} onAccept={(r) => void accept(r)} onClose={() => { setInline(null); view.current?.focus() }} />}
    </div>
  )
}
