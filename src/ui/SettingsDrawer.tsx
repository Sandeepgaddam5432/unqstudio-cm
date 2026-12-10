import { type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { AppearancePanel } from '@/ui/settings/AppearancePanel'
import { AccountTab } from '@/ui/settings/AccountTab'
import { Drawer, Logo, onRovingButtonKeyDown, Section, Segmented, SelectSheet, Switch } from '@/ui/primitives'
import { useApp } from '@/store/app'
import { useSettings } from '@/store/settings'
import { ProvidersTab } from '@/ui/settings/ProvidersTab'
import { ConnectionsTab } from '@/ui/settings/ConnectionsTab'
import { PromptsTab } from '@/ui/settings/PromptsTab'
import { DataTab } from '@/ui/settings/DataTab'
import { DebugTab } from '@/ui/settings/DebugTab'
import { FeaturesTab } from '@/ui/settings/FeaturesTab'
import { allProviders, isProviderEnabled, modelsForProvider, providerHasKey } from '@/store/aiConfig'

const SAME = '__same__'
/** v3.7 smart routing picker: provider-grouped models of every enabled+connected provider (no raw <select>). */
function FastModelPicker() {
  const s = useSettings()
  const options = [{ value: SAME, label: 'Same as active model', hint: 'Prompt enhancer and inline ⌘K use your active model' }]
  for (const p of allProviders().filter((x) => isProviderEnabled(x) && (providerHasKey(x) || x.noKey))) for (const m of modelsForProvider(p).slice(0, 80)) options.push({ value: `${p.id}::${m.id}`, label: m.name || m.id, hint: m.id, group: p.name } as (typeof options)[number])
  const value = s.fastProvider && s.fastModel ? `${s.fastProvider}::${s.fastModel}` : SAME
  return <SelectSheet value={value} aria-label="Fast / Utility model" title="Fast / Utility model" width={260} options={options} onChange={(v) => { if (v === SAME) s.set({ fastProvider: '', fastModel: '' }); else { const i = v.indexOf('::'); s.set({ fastProvider: v.slice(0, i), fastModel: v.slice(i + 2) }) } }} />
}

function ChatAndEditor() {
  const { mode, setMode } = useApp()
  const s = useSettings()
  return (
    <div className="p-5">
      <Section title="Default workspace" description="Studio is chat-first. Code is the full IDE. Switch any time with ⌘E.">
        <Segmented value={mode} onChange={setMode} items={[{ id: 'studio', label: 'Studio' }, { id: 'code', label: 'Code' }]} />
      </Section>
      <Section title="Auto-Heal Builds" description="After an AI turn, wait for the real esbuild compile (plus a short runtime window); if it fails, feed the exact errors and file excerpts back to the model until the build is green.">
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-xl border border-line bg-panel/70 p-3 shadow-xs-surface transition-colors hover:border-line-strong">
            <div><p className="text-sm font-medium">Auto-heal in Build mode</p><p className="text-xs text-muted">On by default. Stop or undo the whole turn from the status pill.</p></div>
            <Switch checked={s.flags.autoHeal !== false} onChange={(v) => s.setFlag('autoHeal', v)} label="Auto-heal builds" />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-panel/70 p-3 shadow-xs-surface transition-colors hover:border-line-strong">
            <div><p className="text-sm font-medium">Multi-step agent loop</p><p className="text-xs text-muted">Lets the model read files, search and verify the build over several steps. Stop or undo the whole turn from the status pill.</p></div>
            <Switch checked={s.flags.agentLoop !== false} onChange={(v) => s.setFlag('agentLoop', v)} label="Multi-step agent loop" />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-panel/70 p-3 shadow-xs-surface transition-colors hover:border-line-strong">
            <div><p className="text-sm font-medium">Max agent steps</p><p className="text-xs text-muted">Model turns per request (1–5).</p></div>
            <Segmented value={String(Math.min(5, Math.max(1, s.agentMaxSteps ?? 3)))} onChange={(v) => s.set({ agentMaxSteps: Number(v) })} items={['1', '2', '3', '4', '5'].map((n) => ({ id: n, label: n }))} />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-line bg-panel/70 p-3 shadow-xs-surface transition-colors hover:border-line-strong">
            <div><p className="text-sm font-medium">Max heal attempts</p><p className="text-xs text-muted">Automatic follow-up turns per request.</p></div>
            <Segmented value={String(Math.min(3, Math.max(1, s.maxAutoHealSteps ?? 3)))} onChange={(v) => s.set({ maxAutoHealSteps: Number(v) })} items={[{ id: '1', label: '1' }, { id: '2', label: '2' }, { id: '3', label: '3' }]} />
          </div>
        </div>
      </Section>
      <Section title="Smart model routing" description="Cheap, quick tasks (prompt enhancer, inline ⌘K edit) can run on a fast model while builds use your flagship model. If the fast model has no key it falls back to the active model.">
        <div className="space-y-2" data-fast-model>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-panel/70 p-3 shadow-xs-surface transition-colors hover:border-line-strong">
            <div className="min-w-0"><p className="text-sm font-medium">Fast / Utility model</p><p className="text-xs text-muted">Default: same as the active model.</p></div>
            <FastModelPicker />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-panel/70 p-3 shadow-xs-surface transition-colors hover:border-line-strong">
            <div><p className="text-sm font-medium">Visual verify (vision models)</p><p className="text-xs text-muted">Let inspect_preview attach a preview screenshot when the active model supports images; otherwise the receipt records Visual as skipped.</p></div>
            <Switch checked={s.flags.visualVerify !== false} onChange={(v) => s.setFlag('visualVerify', v)} label="Visual verify" />
          </div>
        </div>
      </Section>
      <Section title="Agent behaviour">
        <div className="flex items-center justify-between rounded-xl border border-line bg-panel/70 p-3 shadow-xs-surface transition-colors hover:border-line-strong">
          <div><p className="text-sm font-medium">Require approval for file changes</p><p className="text-xs text-muted">Hold AI edits in an approval tray instead of applying immediately.</p></div>
          <Switch checked={s.flags.approvalTray} onChange={(v) => s.setFlag('approvalTray', v)} label="Approval tray" />
        </div>
      </Section>
    </div>
  )
}

interface NavItem { id: string; label: string; render: () => ReactNode }
export const SETTINGS_GROUPS: { label: string; items: NavItem[] }[] = [
  { label: 'AI & Models', items: [{ id: 'providers', label: 'Providers Hub', render: () => <ProvidersTab /> }, { id: 'prompts', label: 'Prompt Rules', render: () => <PromptsTab /> }] },
  { label: 'Workspace', items: [{ id: 'editor', label: 'Chat & Editor', render: () => <ChatAndEditor /> }, { id: 'appearance', label: 'Appearance', render: () => <AppearancePanel /> }] },
  { label: 'Account', items: [{ id: 'account', label: 'Sign In & Cloud Sync', render: () => <AccountTab /> }] },
  { label: 'Integrations', items: [{ id: 'connections', label: 'Connections', render: () => <ConnectionsTab /> }, { id: 'features', label: 'Plugins & MCP', render: () => <FeaturesTab /> }] },
  { label: 'System', items: [{ id: 'data', label: 'Data & Storage', render: () => <DataTab /> }, { id: 'debug', label: 'Debug & Logs', render: () => <DebugTab /> }] },
]
const ALL = SETTINGS_GROUPS.flatMap((g) => g.items)
/** Legacy tab ids (`general`) resolve to their new home. */
const ALIAS: Record<string, string> = { general: 'editor' }

export default function SettingsDrawer() {
  const { settingsOpen, closeSettings, settingsTab, openSettings } = useApp()
  const active = ALL.find((t) => t.id === (ALIAS[settingsTab] ?? settingsTab)) ?? ALL[0]!
  return (
    <Drawer open={settingsOpen} onClose={closeSettings} title={<span className="flex items-center gap-2"><Logo size={18} />Settings</span>}>
      <div className="flex h-full min-h-0 flex-col md:flex-row" data-settings-hub>
        <nav className="hidden w-52 shrink-0 overflow-y-auto border-r border-line bg-subtle/40 p-2 md:block" role="tablist" aria-orientation="vertical" aria-label="Settings sections">
          {SETTINGS_GROUPS.map((g) => (
            <div key={g.label} role="group" aria-label={g.label} className="mb-3">
              <p className="px-2.5 pb-1 pt-1 text-[10px] font-medium uppercase tracking-[0.08em] text-fg-tertiary">{g.label}</p>
              {g.items.map((t) => (
                <button key={t.id} id={`settings-tab-${t.id}`} role="tab" aria-selected={active.id === t.id} aria-controls="settings-panel" tabIndex={active.id === t.id ? 0 : -1} onClick={() => openSettings(t.id)} onKeyDown={(event) => onRovingButtonKeyDown(event, ALL, t.id, (id) => openSettings(id), 'tab', 'vertical')} className={cn('relative flex min-h-10 w-full items-center rounded-lg px-3 text-left text-[13px] font-medium transition-colors', active.id === t.id ? 'bg-accent/10 font-semibold text-accent shadow-xs-surface ring-1 ring-accent/15' : 'text-muted hover:bg-subtle hover:text-fg')}>{active.id === t.id && <span aria-hidden="true" className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-accent" />}{t.label}</button>
              ))}
            </div>
          ))}
        </nav>
        <div className="shrink-0 border-b border-line p-2 md:hidden">
          <SelectSheet value={active.id} onChange={(v) => openSettings(v)} aria-label="Settings section" title="Settings" className="w-full" options={SETTINGS_GROUPS.flatMap((g) => g.items.map((t) => ({ value: t.id, label: t.label, group: g.label })))} />
        </div>
        <div id="settings-panel" role="tabpanel" aria-labelledby={`settings-tab-${active.id}`} tabIndex={0} className="min-h-0 min-w-0 flex-1 overflow-auto" data-settings-panel>{active.render()}</div>
      </div>
    </Drawer>
  )
}
