import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, Eye, EyeOff, FileCode2, Plus, Save, ShieldAlert, Trash2 } from 'lucide-react'
import { Badge, Button, Input } from '@/ui/primitives'
import { publishBlockers, scanFiles } from '@/core/security/leakScanner'
import { useVfsVersion, useWorkspace } from '@/store/workspace'
import { toast } from '@/store/toast'
import { haptic } from '@/lib/haptics'

interface EnvRow { id: number; key: string; value: string }

function parseEnv(raw: string): EnvRow[] {
  const rows: EnvRow[] = []
  let id = 1
  for (const line of raw.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq <= 0) continue
    const key = trimmed.slice(0, eq).trim()
    const value = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '')
    rows.push({ id: id++, key, value })
  }
  return rows
}

function serializeEnv(rows: EnvRow[]): string {
  const clean = rows.filter((r) => r.key.trim().length > 0)
  if (!clean.length) return ''
  return clean
    .map((r) => {
      const val = /\s|#/.test(r.value) ? JSON.stringify(r.value) : r.value
      return `${r.key.trim()}=${val}`
    })
    .join('\n') + '\n'
}

function serializeExample(rows: EnvRow[]): string {
  const clean = rows.filter((r) => r.key.trim().length > 0)
  if (!clean.length) return ''
  return clean.map((r) => `${r.key.trim()}=`).join('\n') + '\n'
}

/** Visual /.env and /.env.example manager with real-time leakScanner.ts secret-leak warnings. */
export function EnvEditor() {
  const vfs = useWorkspace((s) => s.vfs)
  useVfsVersion(vfs)
  const raw = vfs?.read('/.env') ?? ''
  const locked = vfs ? vfs.isLocked('/.env') : false

  const [rows, setRows] = useState<EnvRow[]>(() => parseEnv(raw))
  const [revealed, setRevealed] = useState<Set<number>>(() => new Set())
  const [saving, setSaving] = useState(false)

  useEffect(() => { setRows(parseEnv(raw)) }, [vfs, raw])

  const draftText = useMemo(() => serializeEnv(rows), [rows])
  const dirty = draftText !== raw

  const findings = useMemo(() => {
    const files = { ...(vfs?.textFiles() ?? {}), '/.env': draftText }
    return scanFiles(files)
  }, [vfs, draftText])
  const blockers = useMemo(() => publishBlockers(findings), [findings])

  if (!vfs) return null

  const addRow = () => {
    const nextId = rows.reduce((m, r) => Math.max(m, r.id), 0) + 1
    setRows((r) => [...r, { id: nextId, key: '', value: '' }])
  }

  const updateRow = (id: number, patch: Partial<EnvRow>) => {
    setRows((r) => r.map((x) => (x.id === id ? { ...x, ...patch } : x)))
  }

  const removeRow = (id: number) => {
    setRows((r) => r.filter((x) => x.id !== id))
  }

  const toggleReveal = (id: number) => {
    setRevealed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const saveEnv = async () => {
    if (locked || saving) return
    setSaving(true)
    try {
      await vfs.checkpoint('Before updating /.env', 'auto')
      await vfs.write('/.env', draftText, { actor: 'user' })
      haptic('success')
      toast.success('Saved /.env', 'Excluded automatically from AI context and publish bundles.')
    } catch (e) {
      toast.error('Could not save /.env', e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  const syncExample = async () => {
    if (saving) return
    setSaving(true)
    try {
      const example = serializeExample(rows)
      await vfs.write('/.env.example', example, { actor: 'user' })
      toast.success('Synced /.env.example', 'Keys exported without secret values.')
    } catch (e) {
      toast.error('Could not write /.env.example', e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4" data-ps-section="env" data-env-editor>
      <p className="text-xs leading-relaxed text-muted">
        Manage local environment variables in <code>/.env</code>. Values are automatically excluded from AI prompts and publish/Git pushes. Prefix variables with <code>VITE_</code> only for public browser values (never private secrets).
      </p>

      {findings.length > 0 ? (
        <div role="alert" data-env-findings className="space-y-1.5 rounded-xl border border-danger/35 bg-danger/5 p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-danger">
            <ShieldAlert size={14} />
            <span>{blockers.length} blocking secret{blockers.length === 1 ? '' : 's'} · {findings.length - blockers.length} warning{findings.length - blockers.length === 1 ? '' : 's'}</span>
          </div>
          <ul className="space-y-1 text-[11px]">
            {findings.map((f, i) => (
              <li key={`${f.file}:${f.line}:${i}`} className="flex flex-wrap items-start gap-1.5 text-fg">
                <Badge tone={f.severity === 'block' ? 'danger' : 'warn'}>{f.kind}</Badge>
                <span className="font-mono text-muted">{f.file}:{f.line}</span>
                <span className="text-muted">{f.remediation}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-line bg-panel px-3 py-2 text-xs text-muted">
          <CheckCircle2 size={14} className="text-success" />
          <span>Secret leak scanner clean — no exposed tokens or private keys detected.</span>
        </div>
      )}

      <div className="space-y-2">
        {rows.length === 0 ? (
          <p className="rounded-xl border border-line bg-panel p-4 text-center text-xs text-muted">No environment variables yet. Add one below.</p>
        ) : (
          rows.map((row) => {
            const isPublic = /^VITE_/.test(row.key.trim())
            const showVal = revealed.has(row.id)
            return (
              <div key={row.id} data-env-row className="flex flex-wrap items-center gap-1.5 rounded-xl border border-line bg-panel p-2">
                <Input
                  value={row.key}
                  onChange={(e) => updateRow(row.id, { key: e.target.value })}
                  placeholder="VITE_API_URL"
                  aria-label="Variable name"
                  disabled={locked}
                  className="h-9 min-w-[140px] flex-1 font-mono text-xs"
                />
                <Input
                  type={showVal ? 'text' : 'password'}
                  value={row.value}
                  onChange={(e) => updateRow(row.id, { value: e.target.value })}
                  placeholder="value"
                  aria-label={`Value for ${row.key || 'variable'}`}
                  disabled={locked}
                  className="h-9 min-w-[160px] flex-[1.4] font-mono text-xs"
                />
                <Badge tone={isPublic ? 'warn' : 'neutral'} className="shrink-0 text-[10px]">
                  {isPublic ? 'Browser (VITE_)' : 'Server-only'}
                </Badge>
                <button
                  type="button"
                  onClick={() => toggleReveal(row.id)}
                  aria-label={showVal ? 'Hide value' : 'Reveal value'}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-subtle hover:text-fg"
                >
                  {showVal ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => removeRow(row.id)}
                  aria-label={`Remove ${row.key || 'row'}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-danger/10 hover:text-danger disabled:opacity-40"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            )
          })
        )}
      </div>

      {locked && (
        <div className="flex items-center gap-1.5 text-xs text-warn">
          <AlertTriangle size={13} />
          <span>/.env is currently locked — unlock it in the file tree to save changes.</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" disabled={locked} onClick={addRow} data-add-env>
            <Plus size={13} />Add variable
          </Button>
          <Button size="sm" variant="secondary" disabled={rows.length === 0 || saving} onClick={() => void syncExample()} data-sync-example>
            <FileCode2 size={13} />Sync /.env.example
          </Button>
        </div>
        <Button size="sm" variant="accent" disabled={!dirty || locked || saving} onClick={() => void saveEnv()} data-save-env>
          <Save size={13} />{saving ? 'Saving…' : dirty ? 'Save /.env' : 'Saved'}
        </Button>
      </div>
    </div>
  )
}
