import { useEffect, useMemo, useState } from 'react'
import { Check, ChevronDown, Columns2, GitCompareArrows, Rows2, Undo2, X } from 'lucide-react'
import { Badge, Button, Dropdown, Segmented } from '@/ui/primitives'
import { buildSplitRows, buildUnifiedRows, countLineChanges } from '@/core/vfs/lineDiff'
import { applyHunks, computeHunks } from '@/core/vfs/hunkDiff'
import { useWorkspace, type DiffTarget } from '@/store/workspace'
import { cn } from '@/lib/cn'
import { timeAgo } from '@/lib/util'
import { toast } from '@/store/toast'
import type { CheckpointMeta } from '@/core/vfs/types'

const cellCls = { ctx: '', del: 'bg-danger/10', add: 'bg-success/10' }
const markCls = { ctx: 'text-faint', del: 'text-danger', add: 'text-success' }

export function DiffViewer({ target, onClose }: { target: DiffTarget; onClose: () => void }) {
  const vfs = useWorkspace((s) => s.vfs)
  const [view, setView] = useState<'split' | 'unified' | 'hunks'>('split')
  const [cur, setCur] = useState<DiffTarget>(target)
  const [cps, setCps] = useState<CheckpointMeta[]>([])
  useEffect(() => setCur(target), [target])
  useEffect(() => { setCps(vfs ? vfs.listCheckpoints().slice().reverse() : []) }, [vfs, target])

  const split = useMemo(() => buildSplitRows(cur.before, cur.after), [cur])
  const unified = useMemo(() => buildUnifiedRows(cur.before, cur.after), [cur])
  const hunks = useMemo(() => computeHunks(cur.before, cur.after), [cur])
  const counts = useMemo(() => countLineChanges(cur.before, cur.after), [cur])

  const [accepted, setAccepted] = useState<Set<number>>(() => new Set(hunks.map((h) => h.index)))
  useEffect(() => { setAccepted(new Set(hunks.map((h) => h.index))) }, [hunks])

  const toggleHunk = (idx: number, accept: boolean) => {
    setAccepted((prev) => {
      const next = new Set(prev)
      if (accept) next.add(idx)
      else next.delete(idx)
      return next
    })
  }

  const compareWith = async (cp: CheckpointMeta) => {
    if (!vfs) return
    const snap = await vfs.getCheckpointSnapshot(cp.id)
    setCur({ path: cur.path, before: snap[cur.path]?.c ?? '', after: vfs.read(cur.path) ?? '', label: `vs “${cp.label}”`, existed: !!snap[cur.path] })
  }
  const revert = async () => {
    if (!vfs) return
    if (cur.existed === false) await vfs.remove(cur.path)
    else await vfs.write(cur.path, cur.before, { actor: 'user' })
    toast.success('Reverted', cur.path)
    onClose()
  }
  const applySelectedHunks = async () => {
    if (!vfs) return
    const merged = applyHunks(cur.before, cur.after, accepted)
    await vfs.checkpoint(`Before partial hunk apply on ${cur.path}`, 'auto')
    await vfs.write(cur.path, merged, { actor: 'user' })
    toast.success('Applied selected hunks', `${accepted.size}/${hunks.length} hunks kept in ${cur.path}.`)
    onClose()
  }

  const partialSelection = hunks.length > 0 && accepted.size < hunks.length

  return (
    <div className="flex h-full flex-col bg-bg">
      <div className="flex h-10 min-w-0 shrink-0 items-center gap-2 border-b border-line bg-panel px-3">
        <span className="min-w-0 flex-1 truncate font-mono text-xs">{cur.path}</span>
        <span className="hidden truncate text-[11px] text-muted sm:block">{cur.label}</span>
        <span className="shrink-0 font-mono text-[11px]"><span className="text-success">+{counts.added}</span> <span className="text-danger">−{counts.removed}</span></span>
        <div role="group" aria-label="Diff actions" className="ml-auto flex max-w-[75%] shrink-0 items-center gap-1.5 overflow-x-auto scrollbar-none">
          <Dropdown
            align="end"
            width={260}
            trigger={<Button size="xs" variant="secondary" className="min-h-8 rounded-lg">Compare with<ChevronDown size={11} /></Button>}
            items={cps.length ? cps.slice(0, 30).map((cp) => ({ label: cp.label, hint: timeAgo(cp.createdAt), onSelect: () => void compareWith(cp) })) : [{ label: 'No checkpoints', disabled: true }]}
          />
          <Segmented
            size="sm"
            value={view}
            onChange={setView}
            items={[
              { id: 'split', label: <Columns2 size={12} aria-label="Split diff" /> },
              { id: 'unified', label: <Rows2 size={12} aria-label="Unified diff" /> },
              { id: 'hunks', label: <span className="flex items-center gap-1"><GitCompareArrows size={12} />Hunks</span> },
            ]}
          />
          <Button size="xs" variant="secondary" className="min-h-8 rounded-lg" onClick={() => void revert()}><Undo2 size={11} />Revert</Button>
          {view === 'hunks' || partialSelection ? (
            <Button size="xs" variant="accent" className="min-h-8 rounded-lg" data-apply-hunks onClick={() => void applySelectedHunks()}>
              <Check size={11} />Apply {accepted.size}/{hunks.length}
            </Button>
          ) : (
            <Button size="xs" variant="accent" className="min-h-8 rounded-lg" onClick={onClose}><Check size={11} />Accept</Button>
          )}
          <Button size="icon-sm" variant="ghost" onClick={onClose} aria-label="Close diff"><X size={14} /></Button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto font-mono text-[12px] leading-[1.55]">
        {cur.before === cur.after ? <p className="p-6 text-center font-sans text-sm text-muted">No differences.</p>
        : view === 'hunks' ? (
          <div className="space-y-3 p-3" data-hunk-review>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-panel px-3 py-2 font-sans text-xs">
              <span className="text-muted">
                <strong className="font-semibold text-fg">{accepted.size}</strong> of {hunks.length} hunk{hunks.length === 1 ? '' : 's'} accepted
              </span>
              <div className="flex items-center gap-1.5">
                <Button size="xs" variant="secondary" onClick={() => setAccepted(new Set(hunks.map((h) => h.index)))}>Accept all</Button>
                <Button size="xs" variant="secondary" onClick={() => setAccepted(new Set())}>Reject all</Button>
              </div>
            </div>
            {hunks.map((h) => {
              const on = accepted.has(h.index)
              return (
                <div
                  key={h.index}
                  data-hunk-card={h.index}
                  className={cn('overflow-hidden rounded-xl border bg-panel transition-colors', on ? 'border-line' : 'border-danger/30 opacity-75')}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-subtle/60 px-3 py-1.5 font-sans text-[11px]">
                    <div className="flex items-center gap-2">
                      <Badge tone={on ? 'success' : 'danger'}>{on ? 'Accepted' : 'Rejected'}</Badge>
                      <span className="font-mono text-muted">@@ −{h.beforeStart},{h.removed.length} +{h.afterStart},{h.added.length} @@</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-pressed={on}
                        data-hunk-accept={h.index}
                        onClick={() => toggleHunk(h.index, true)}
                        className={cn('rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors', on ? 'border-success/40 bg-success/12 text-success' : 'border-line text-muted hover:text-fg')}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        aria-pressed={!on}
                        data-hunk-reject={h.index}
                        onClick={() => toggleHunk(h.index, false)}
                        className={cn('rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors', !on ? 'border-danger/40 bg-danger/12 text-danger' : 'border-line text-muted hover:text-fg')}
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    {h.contextBefore.map((line, i) => (
                      <div key={`cb-${i}`} className="flex px-3 text-muted"><span className="w-5 shrink-0 select-none text-faint"> </span><span className="whitespace-pre-wrap break-all">{line}</span></div>
                    ))}
                    {h.removed.map((line, i) => (
                      <div key={`rm-${i}`} className="flex bg-danger/10 px-3"><span className="w-5 shrink-0 select-none text-danger">−</span><span className="whitespace-pre-wrap break-all">{line}</span></div>
                    ))}
                    {h.added.map((line, i) => (
                      <div key={`ad-${i}`} className="flex bg-success/10 px-3"><span className="w-5 shrink-0 select-none text-success">+</span><span className="whitespace-pre-wrap break-all">{line}</span></div>
                    ))}
                    {h.contextAfter.map((line, i) => (
                      <div key={`ca-${i}`} className="flex px-3 text-muted"><span className="w-5 shrink-0 select-none text-faint"> </span><span className="whitespace-pre-wrap break-all">{line}</span></div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )
        : view === 'split' ? (
          <table className="w-full table-fixed border-collapse">
            <tbody>
              {split.map((r, i) => r.skip ? (
                <tr key={i}><td colSpan={4} className="bg-subtle py-0.5 text-center font-sans text-[11px] text-faint">⋯ {r.skip} unchanged lines</td></tr>
              ) : (
                <tr key={i}>
                  {(['left', 'right'] as const).map((side) => {
                    const c = r[side]
                    return [
                      <td key={side + 'n'} className={cn('w-10 select-none px-2 text-right align-top', c ? cn(cellCls[c.type], markCls[c.type]) : 'bg-subtle/50')}>{c?.n}</td>,
                      <td key={side + 't'} className={cn('whitespace-pre-wrap break-all px-2 align-top', side === 'left' && 'border-r border-line', c ? cellCls[c.type] : 'bg-subtle/50')}>{c?.text}</td>,
                    ]
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full border-collapse">
            <tbody>
              {unified.map((r, i) => r.skip ? (
                <tr key={i}><td colSpan={3} className="bg-subtle py-0.5 text-center font-sans text-[11px] text-faint">⋯ {r.skip} unchanged lines</td></tr>
              ) : (
                <tr key={i} className={cellCls[r.cell!.type]}>
                  <td className={cn('w-10 select-none px-2 text-right align-top', markCls[r.cell!.type])}>{r.cell!.n}</td>
                  <td className={cn('w-4 select-none align-top', markCls[r.cell!.type])}>{r.cell!.type === 'add' ? '+' : r.cell!.type === 'del' ? '−' : ''}</td>
                  <td className="whitespace-pre-wrap break-all px-2 align-top">{r.cell!.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
