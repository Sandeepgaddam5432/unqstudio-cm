import { useMemo, useState } from 'react'
import { AlertTriangle, Copy, Database, Plus, Save, Sparkles, Table2, Trash2 } from 'lucide-react'
import { Badge, Button, Input, Section, SelectSheet } from '@/ui/primitives'
import { generateSeedSql, generateSql, isDestructiveSql, migrationPath, SQL_TYPES, validateModel, type Column, type SchemaModel, type Table } from '@/services/supabase/erd'
import { useWorkspace } from '@/store/workspace'
import { useChatBus } from '@/store/chatBus'
import { toast } from '@/store/toast'
import { haptic } from '@/lib/haptics'
import { cn } from '@/lib/cn'

const PRESETS: Record<'tasks' | 'blog' | 'shop', { label: string; slug: string; model: SchemaModel }> = {
  tasks: {
    label: 'SaaS Tasks',
    slug: 'saas_tasks',
    model: {
      tables: [
        {
          name: 'projects',
          rls: 'owner',
          ownerColumn: 'user_id',
          realtime: true,
          columns: [
            { name: 'id', type: 'uuid', pk: true },
            { name: 'user_id', type: 'uuid', notNull: true },
            { name: 'name', type: 'text', notNull: true },
            { name: 'created_at', type: 'timestamptz', notNull: true, default: 'now()' },
          ],
        },
        {
          name: 'tasks',
          rls: 'owner',
          ownerColumn: 'user_id',
          realtime: true,
          columns: [
            { name: 'id', type: 'uuid', pk: true },
            { name: 'user_id', type: 'uuid', notNull: true },
            { name: 'project_id', type: 'uuid', notNull: true, references: { table: 'projects', column: 'id', onDelete: 'cascade' } },
            { name: 'title', type: 'text', notNull: true },
            { name: 'completed', type: 'bool', notNull: true, default: 'false' },
            { name: 'created_at', type: 'timestamptz', notNull: true, default: 'now()' },
          ],
        },
      ],
    },
  },
  blog: {
    label: 'Blog & Comments',
    slug: 'blog_schema',
    model: {
      tables: [
        {
          name: 'posts',
          rls: 'owner',
          ownerColumn: 'user_id',
          columns: [
            { name: 'id', type: 'uuid', pk: true },
            { name: 'user_id', type: 'uuid', notNull: true },
            { name: 'title', type: 'text', notNull: true },
            { name: 'slug', type: 'text', notNull: true, unique: true },
            { name: 'body', type: 'text', notNull: true },
            { name: 'published', type: 'bool', notNull: true, default: 'false' },
            { name: 'created_at', type: 'timestamptz', notNull: true, default: 'now()' },
          ],
        },
      ],
    },
  },
  shop: {
    label: 'Storefront',
    slug: 'storefront_schema',
    model: {
      tables: [
        {
          name: 'products',
          rls: 'none',
          columns: [
            { name: 'id', type: 'uuid', pk: true },
            { name: 'name', type: 'text', notNull: true },
            { name: 'price_cents', type: 'int4', notNull: true },
            { name: 'in_stock', type: 'bool', notNull: true, default: 'true' },
          ],
        },
        {
          name: 'orders',
          rls: 'owner',
          ownerColumn: 'user_id',
          columns: [
            { name: 'id', type: 'uuid', pk: true },
            { name: 'user_id', type: 'uuid', notNull: true },
            { name: 'product_id', type: 'uuid', notNull: true, references: { table: 'products', column: 'id', onDelete: 'restrict' } },
            { name: 'total_amount', type: 'numeric', notNull: true },
            { name: 'created_at', type: 'timestamptz', notNull: true, default: 'now()' },
          ],
        },
      ],
    },
  },
}

const TYPE_OPTIONS = SQL_TYPES.map((t) => ({ value: t, label: t }))

/** Visual Supabase relational schema designer powered by services/supabase/erd.ts. Works offline without credentials. */
export function SchemaDesigner() {
  const vfs = useWorkspace((s) => s.vfs)
  const [slug, setSlug] = useState(PRESETS.tasks.slug)
  const [model, setModel] = useState<SchemaModel>(() => structuredClone(PRESETS.tasks.model))
  const [includeSeed, setIncludeSeed] = useState(true)
  const [saving, setSaving] = useState(false)

  const errors = useMemo(() => validateModel(model), [model])
  const sql = useMemo(() => {
    if (errors.length || model.tables.length === 0) return ''
    try { return generateSql(model) } catch { return '' }
  }, [model, errors])
  const seedSql = useMemo(() => {
    if (!includeSeed || errors.length || model.tables.length === 0) return ''
    try { return generateSeedSql(model, 5) } catch { return '' }
  }, [model, errors, includeSeed])
  const destructive = useMemo(() => isDestructiveSql(sql), [sql])

  const updateTable = (ti: number, patch: Partial<Table>) => {
    setModel((m) => ({
      tables: m.tables.map((t, i) => (i === ti ? { ...t, ...patch } : t)),
    }))
  }

  const toggleOwnerRls = (ti: number) => {
    setModel((m) => ({
      tables: m.tables.map((t, i) => {
        if (i !== ti) return t
        const nextRls = t.rls === 'owner' ? 'none' : 'owner'
        const ownerCol = t.ownerColumn ?? 'user_id'
        const hasOwner = t.columns.some((c) => c.name === ownerCol)
        const columns = nextRls === 'owner' && !hasOwner
          ? [...t.columns, { name: ownerCol, type: 'uuid', notNull: true }]
          : t.columns
        return { ...t, rls: nextRls, ownerColumn: ownerCol, columns }
      }),
    }))
  }

  const addTable = () => {
    const n = model.tables.length + 1
    setModel((m) => ({
      tables: [
        ...m.tables,
        {
          name: `table_${n}`,
          rls: 'owner',
          ownerColumn: 'user_id',
          columns: [
            { name: 'id', type: 'uuid', pk: true },
            { name: 'user_id', type: 'uuid', notNull: true },
            { name: 'title', type: 'text', notNull: true },
            { name: 'created_at', type: 'timestamptz', notNull: true, default: 'now()' },
          ],
        },
      ],
    }))
  }

  const removeTable = (ti: number) => {
    setModel((m) => ({ tables: m.tables.filter((_, i) => i !== ti) }))
  }

  const addColumn = (ti: number) => {
    setModel((m) => ({
      tables: m.tables.map((t, i) => (i === ti ? { ...t, columns: [...t.columns, { name: `col_${t.columns.length + 1}`, type: 'text', notNull: false }] } : t)),
    }))
  }

  const updateColumn = (ti: number, ci: number, patch: Partial<Column>) => {
    setModel((m) => ({
      tables: m.tables.map((t, i) => (
        i === ti ? { ...t, columns: t.columns.map((c, j) => (j === ci ? { ...c, ...patch } : c)) } : t
      )),
    }))
  }

  const removeColumn = (ti: number, ci: number) => {
    setModel((m) => ({
      tables: m.tables.map((t, i) => (i === ti ? { ...t, columns: t.columns.filter((_, j) => j !== ci) } : t)),
    }))
  }

  const saveMigration = async () => {
    if (!vfs || !sql || destructive) return
    setSaving(true)
    try {
      const nums = vfs.paths()
        .map((p) => /^\/supabase\/migrations\/(\d+)_/.exec(p)?.[1])
        .filter((x): x is string => Boolean(x))
        .map((x) => Number.parseInt(x, 10))
      const nextNum = (nums.length ? Math.max(...nums) : 0) + 1
      const path = migrationPath(nextNum, slug || 'schema')
      const files: Record<string, string> = { [path]: sql }
      if (includeSeed && seedSql) files['/supabase/seed.sql'] = seedSql
      await vfs.checkpoint(`Before schema migration ${slug || 'schema'}`, 'auto')
      await vfs.writeMany(files, { actor: 'user' })
      await vfs.checkpoint(`Saved migration ${path}`, 'manual')
      haptic('success')
      toast.success('Migration saved', includeSeed ? `Wrote ${path} and /supabase/seed.sql.` : `Wrote ${path}.`)
    } catch (e) {
      toast.error('Could not save migration', e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  const askAiToBuildUi = () => {
    if (!sql) return
    useChatBus.getState().enqueue({
      text: `Build a clean, typed React UI connected to this Supabase Postgres schema (using @/lib/supabase if present or clean state fallback):\n\n\`\`\`sql\n${sql}\`\`\``,
      mode: 'build',
    })
    toast.info('Sent to Chat', 'Schema queued for AI UI generation.')
  }

  return (
    <div data-schema-designer className="space-y-4">
      <Section
        title="Visual schema designer"
        description="Model Postgres tables, foreign keys, owner Row Level Security policies, and Realtime publications. Generates deterministic SQL migrations directly into /supabase/migrations/."
        right={
          <div className="flex flex-wrap gap-1.5">
            {(Object.entries(PRESETS) as Array<[keyof typeof PRESETS, typeof PRESETS[keyof typeof PRESETS]]>).map(([id, preset]) => (
              <Button
                key={id}
                size="xs"
                variant="secondary"
                onClick={() => { setSlug(preset.slug); setModel(structuredClone(preset.model)) }}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        }
      >
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Input
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="migration_name"
            aria-label="Migration name"
            className="h-9 max-w-xs font-mono text-xs"
          />
          <Button size="sm" variant="secondary" onClick={addTable} data-add-table>
            <Plus size={13} />Add table
          </Button>
          <label className="ml-auto flex items-center gap-1.5 text-xs text-muted">
            <input type="checkbox" checked={includeSeed} onChange={(e) => setIncludeSeed(e.target.checked)} aria-label="Generate seed SQL" />
            Include seed.sql
          </label>
        </div>

        <div className="space-y-3">
          {model.tables.map((t, ti) => (
            <div key={ti} data-schema-table={t.name} className="rounded-xl border border-line bg-panel p-3">
              <div className="mb-2.5 flex flex-wrap items-center gap-2">
                <Table2 size={14} className="shrink-0 text-accent" />
                <Input
                  value={t.name}
                  onChange={(e) => updateTable(ti, { name: e.target.value })}
                  aria-label={`Table ${ti + 1} name`}
                  className="h-8 w-44 font-mono text-xs font-medium"
                />
                <button
                  type="button"
                  onClick={() => toggleOwnerRls(ti)}
                  aria-pressed={t.rls === 'owner'}
                  className={cn('rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors', t.rls === 'owner' ? 'border-accent/40 bg-accent/10 text-accent' : 'border-line text-muted hover:text-fg')}
                >
                  Owner RLS
                </button>
                <button
                  type="button"
                  onClick={() => updateTable(ti, { realtime: !t.realtime })}
                  aria-pressed={Boolean(t.realtime)}
                  className={cn('rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors', t.realtime ? 'border-success/40 bg-success/10 text-success' : 'border-line text-muted hover:text-fg')}
                >
                  Realtime
                </button>
                <Button size="icon-sm" variant="ghost" className="ml-auto text-muted hover:text-danger" onClick={() => removeTable(ti)} aria-label={`Remove table ${t.name}`}>
                  <Trash2 size={13} />
                </Button>
              </div>

              <div className="space-y-1.5">
                {t.columns.map((c, ci) => {
                  const refValue = c.references ? `${c.references.table}.${c.references.column}` : ''
                  const refOptions = [
                    { value: '', label: 'No FK' },
                    ...model.tables
                      .filter((other) => other.name !== t.name)
                      .flatMap((other) => other.columns.filter((oc) => oc.pk).map((oc) => ({ value: `${other.name}.${oc.name}`, label: `→ ${other.name}.${oc.name}` }))),
                  ]
                  return (
                    <div key={ci} className="flex flex-wrap items-center gap-1.5 rounded-lg border border-line/70 bg-bg px-2 py-1.5">
                      <Input
                        value={c.name}
                        onChange={(e) => updateColumn(ti, ci, { name: e.target.value })}
                        aria-label={`Column ${ci + 1} name in ${t.name}`}
                        className="h-8 w-32 font-mono text-xs"
                      />
                      <SelectSheet
                        value={c.type}
                        onChange={(v) => updateColumn(ti, ci, { type: v })}
                        options={TYPE_OPTIONS}
                        aria-label={`Column ${c.name} SQL type`}
                        className="h-8 w-32 rounded-lg font-mono text-xs"
                      />
                      {refOptions.length > 1 && (
                        <SelectSheet
                          value={refValue}
                          onChange={(v) => {
                            if (!v) updateColumn(ti, ci, { references: undefined })
                            else {
                              const [rt, rc] = v.split('.')
                              if (rt && rc) updateColumn(ti, ci, { references: { table: rt, column: rc, onDelete: 'cascade' } })
                            }
                          }}
                          options={refOptions}
                          aria-label={`Foreign key for ${c.name}`}
                          className="h-8 w-36 rounded-lg font-mono text-[11px]"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => updateColumn(ti, ci, { pk: !c.pk })}
                        aria-pressed={Boolean(c.pk)}
                        className={cn('rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium', c.pk ? 'border-accent/40 bg-accent/10 text-accent' : 'border-line text-muted')}
                      >
                        PK
                      </button>
                      <button
                        type="button"
                        onClick={() => updateColumn(ti, ci, { notNull: !c.notNull })}
                        aria-pressed={Boolean(c.notNull || c.pk)}
                        className={cn('rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium', c.notNull || c.pk ? 'border-line-strong bg-subtle text-fg' : 'border-line text-muted')}
                      >
                        NN
                      </button>
                      <button
                        type="button"
                        onClick={() => updateColumn(ti, ci, { unique: !c.unique })}
                        aria-pressed={Boolean(c.unique)}
                        className={cn('rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium', c.unique ? 'border-line-strong bg-subtle text-fg' : 'border-line text-muted')}
                      >
                        UQ
                      </button>
                      <button
                        type="button"
                        onClick={() => removeColumn(ti, ci)}
                        aria-label={`Delete column ${c.name}`}
                        className="ml-auto flex h-7 w-7 items-center justify-center rounded text-faint hover:bg-danger/10 hover:text-danger"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )
                })}
              </div>

              <div className="mt-2">
                <Button size="xs" variant="ghost" onClick={() => addColumn(ti)}>
                  <Plus size={11} />Add column
                </Button>
              </div>
            </div>
          ))}
        </div>

        {errors.length > 0 && (
          <div role="alert" data-schema-errors className="mt-3 rounded-xl border border-danger/35 bg-danger/5 p-3 text-xs text-danger">
            <div className="mb-1 flex items-center gap-1.5 font-semibold"><AlertTriangle size={13} />Schema validation issues</div>
            <ul className="list-disc space-y-0.5 pl-4">
              {errors.map((e, i) => <li key={i}>{e}</li>)}
            </ul>
          </div>
        )}

        {sql && (
          <div className="mt-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Database size={13} className="text-muted" />
                <span className="text-xs font-medium text-fg">Generated migration SQL</span>
                {destructive && <Badge tone="danger">Destructive SQL blocked</Badge>}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button size="xs" variant="secondary" onClick={() => { void navigator.clipboard.writeText(sql); toast.success('SQL copied') }}>
                  <Copy size={11} />Copy SQL
                </Button>
                <Button size="xs" variant="secondary" onClick={askAiToBuildUi}>
                  <Sparkles size={11} />Build UI with AI
                </Button>
                <Button size="xs" variant="accent" data-save-migration disabled={saving || destructive || !vfs} onClick={() => void saveMigration()}>
                  <Save size={11} />{saving ? 'Saving…' : 'Save migration'}
                </Button>
              </div>
            </div>
            <pre data-generated-sql className="max-h-56 overflow-auto rounded-xl border border-line bg-subtle p-3 font-mono text-[11px] leading-relaxed text-fg">{sql}</pre>
            {includeSeed && seedSql && (
              <details className="rounded-xl border border-line bg-panel px-3 py-2">
                <summary className="cursor-pointer text-xs font-medium text-muted">Preview idempotent seed.sql (5 rows / table)</summary>
                <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-subtle p-2.5 font-mono text-[11px] leading-relaxed text-fg">{seedSql}</pre>
              </details>
            )}
          </div>
        )}
      </Section>
    </div>
  )
}
