import { useMemo, useState } from 'react'
import { CheckCircle2, ShieldAlert, Sparkles, X } from 'lucide-react'
import { Badge, Button, Input } from '@/ui/primitives'
import { auditProjectA11y, contrastRatio, formatA11yReport, wcagLevel } from '@/core/runtime/a11yChecks'
import { useVfsVersion, useWorkspace } from '@/store/workspace'
import { usePreview } from '@/store/preview'
import { useChatBus } from '@/store/chatBus'
import { toast } from '@/store/toast'
import { cn } from '@/lib/cn'

/** Docked accessibility & WCAG contrast audit drawer powered by a11yChecks.ts. */
export function A11yAudit() {
  const vfs = useWorkspace((s) => s.vfs)
  const vfsVer = useVfsVersion(vfs)
  const close = () => usePreview.getState().set({ a11yOpen: false })
  const [tab, setTab] = useState<'issues' | 'contrast'>('issues')
  const [fg, setFg] = useState('#18181b')
  const [bg, setBg] = useState('#ffffff')

  const report = useMemo(() => {
    void vfsVer
    return auditProjectA11y(vfs?.textFiles() ?? {})
  }, [vfs, vfsVer])

  const customRatio = contrastRatio(fg, bg)
  const customNormal = customRatio !== null ? wcagLevel(customRatio, false) : null
  const customLarge = customRatio !== null ? wcagLevel(customRatio, true) : null

  const fixWithAi = () => {
    if (!report.issues.length) return
    useChatBus.getState().enqueue({
      text: `Fix these WCAG accessibility issues in the project while preserving the current visual design:\n\n${formatA11yReport(report)}`,
      mode: 'build',
    })
    toast.info('Sent to AI', `${report.issues.length} accessibility finding${report.issues.length === 1 ? '' : 's'} queued in Chat.`)
  }

  const scoreTone = report.score >= 90 ? 'success' : report.score >= 70 ? 'warn' : 'danger'

  return (
    <div data-a11y-drawer className="flex h-56 shrink-0 flex-col border-t border-line bg-panel">
      <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-line px-2.5">
        <div className="flex items-center gap-2">
          <Badge tone={scoreTone} data-a11y-score className="font-mono text-[11px]">{report.score}/100</Badge>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setTab('issues')}
              data-a11y-tab="issues"
              className={cn('rounded px-2 py-0.5 text-[11px] font-medium', tab === 'issues' ? 'bg-subtle text-fg' : 'text-muted hover:text-fg')}
            >
              Issues ({report.issues.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('contrast')}
              data-a11y-tab="contrast"
              className={cn('rounded px-2 py-0.5 text-[11px] font-medium', tab === 'contrast' ? 'bg-subtle text-fg' : 'text-muted hover:text-fg')}
            >
              Contrast ({report.contrastChecks.length})
            </button>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {report.issues.length > 0 && (
            <Button size="xs" variant="accent" onClick={fixWithAi}>
              <Sparkles size={11} />Fix with AI
            </Button>
          )}
          <Button size="icon-sm" variant="ghost" onClick={close} aria-label="Close accessibility audit">
            <X size={13} />
          </Button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto p-2.5">
        {tab === 'issues' ? (
          report.issues.length === 0 ? (
            <div className="flex h-full items-center justify-center gap-2 text-xs text-muted">
              <CheckCircle2 size={15} className="text-success" />
              <span>All checked WCAG contrast, alt-text, label, and touch-target rules passed.</span>
            </div>
          ) : (
            <ul className="space-y-1.5" data-a11y-issues>
              {report.issues.map((issue, i) => (
                <li key={`${issue.file}:${issue.line}:${issue.rule}:${i}`} className="flex items-start gap-2 rounded-lg border border-line bg-bg px-2.5 py-2 text-xs">
                  <ShieldAlert size={13} className={cn('mt-0.5 shrink-0', issue.severity === 'error' ? 'text-danger' : 'text-warn')} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={issue.severity === 'error' ? 'danger' : 'warn'}>{issue.severity}</Badge>
                      <span className="font-mono text-[11px] text-muted">{issue.file}:{issue.line}</span>
                      <span className="font-mono text-[10px] text-faint">WCAG {issue.wcag}</span>
                    </div>
                    <p className="mt-1 text-[12px] text-fg">{issue.message}</p>
                  </div>
                </li>
              ))}
            </ul>
          )
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-bg p-2">
              <span className="text-[11px] font-medium text-muted">Quick contrast check</span>
              <div className="flex items-center gap-1.5">
                <span className="h-5 w-5 shrink-0 rounded border border-line" style={{ background: fg }} aria-hidden />
                <Input value={fg} onChange={(e) => setFg(e.target.value)} aria-label="Foreground hex color" className="h-7 w-24 font-mono text-[11px]" />
              </div>
              <span className="text-[11px] text-faint">on</span>
              <div className="flex items-center gap-1.5">
                <span className="h-5 w-5 shrink-0 rounded border border-line" style={{ background: bg }} aria-hidden />
                <Input value={bg} onChange={(e) => setBg(e.target.value)} aria-label="Background hex color" className="h-7 w-24 font-mono text-[11px]" />
              </div>
              {customRatio !== null ? (
                <div className="flex items-center gap-1.5 font-mono text-[11px]" data-custom-contrast>
                  <span className="font-semibold text-fg">{customRatio}:1</span>
                  <Badge tone={customNormal === 'fail' ? 'danger' : 'success'}>Normal: {customNormal}</Badge>
                  <Badge tone={customLarge === 'fail' ? 'danger' : 'success'}>Large: {customLarge}</Badge>
                </div>
              ) : (
                <span className="text-[11px] text-danger">Enter valid #hex or rgb()</span>
              )}
            </div>

            {report.contrastChecks.length === 0 ? (
              <p className="text-xs text-muted">No CSS custom property color pairs (--fg/--bg) detected in stylesheets.</p>
            ) : (
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {report.contrastChecks.map((c, i) => (
                  <div key={`${c.label}-${i}`} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-bg px-2.5 py-1.5 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-line text-[10px] font-semibold" style={{ color: c.fg, background: c.bg }} aria-hidden>Aa</span>
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-medium text-fg">{c.label}</p>
                        <p className="truncate font-mono text-[10px] text-faint">{c.fg} / {c.bg}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="font-mono text-[11px] text-muted">{c.ratio}:1</span>
                      <Badge tone={c.level === 'fail' ? 'danger' : 'success'}>{c.level}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
