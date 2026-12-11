import { useEffect, useMemo, useRef, useState } from 'react'
import { ExternalLink, Package, Plus, Search, Trash2 } from 'lucide-react'
import { Badge, Button, Input, Spinner } from '@/ui/primitives'
import { addDependency, esmWarmUrl, removeDependency, searchNpm, type NpmPackage } from '@/core/runtime/npmSearch'
import { useVfsVersion, useWorkspace } from '@/store/workspace'
import { toast } from '@/store/toast'
import { haptic } from '@/lib/haptics'

const POPULAR: ReadonlyArray<{ name: string; version: string; description: string }> = [
  { name: 'lucide-react', version: '0.475.0', description: 'Crisp SVG icon library for React' },
  { name: 'framer-motion', version: '11.15.0', description: 'Declarative animations & gestures' },
  { name: 'recharts', version: '2.15.0', description: 'Composable React charting library' },
  { name: 'zustand', version: '5.0.3', description: 'Minimal reactive state store' },
  { name: 'date-fns', version: '4.1.0', description: 'Modern date utility toolkit' },
  { name: 'zod', version: '3.24.1', description: 'TypeScript-first schema validation' },
]

interface InstalledRow { name: string; version: string; dev: boolean }

function parseInstalled(raw: string | undefined): InstalledRow[] {
  if (!raw) return []
  try {
    const pkg = JSON.parse(raw) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> }
    const deps = Object.entries(pkg.dependencies ?? {}).map(([name, version]) => ({ name, version, dev: false }))
    const devDeps = Object.entries(pkg.devDependencies ?? {}).map(([name, version]) => ({ name, version, dev: true }))
    return [...deps, ...devDeps].sort((a, b) => a.name.localeCompare(b.name))
  } catch {
    return []
  }
}

/** Terminal-free npm package manager backed by npmSearch.ts + esm.sh warm-up. */
export function PackageManager() {
  const vfs = useWorkspace((s) => s.vfs)
  useVfsVersion(vfs)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<NpmPackage[]>([])
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busyPkg, setBusyPkg] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const pkgRaw = vfs?.read('/package.json')
  const locked = vfs ? vfs.isLocked('/package.json') : false
  const installed = useMemo(() => parseInstalled(pkgRaw), [pkgRaw])
  const installedMap = useMemo(() => new Map(installed.map((p) => [p.name, p])), [installed])

  useEffect(() => {
    const q = query.trim()
    abortRef.current?.abort()
    if (q.length < 2) { setResults([]); setError(null); setSearching(false); return }
    const ctl = new AbortController()
    abortRef.current = ctl
    const t = setTimeout(() => {
      setSearching(true)
      setError(null)
      void searchNpm(q, fetch, ctl.signal)
        .then((pkgs) => { if (!ctl.signal.aborted) setResults(pkgs) })
        .catch((e) => { if (!ctl.signal.aborted) setError(e instanceof Error ? e.message : String(e)) })
        .finally(() => { if (!ctl.signal.aborted) setSearching(false) })
    }, 260)
    return () => { clearTimeout(t); ctl.abort() }
  }, [query])

  if (!vfs) return null

  const install = async (name: string, version: string) => {
    if (locked) { toast.error('/package.json is locked', 'Unlock /package.json before installing packages.'); return }
    setBusyPkg(name)
    try {
      const next = addDependency(vfs.read('/package.json') ?? '{}', name, version, false)
      await vfs.checkpoint(`Before installing ${name}`, 'auto')
      await vfs.write('/package.json', next, { actor: 'user' })
      haptic('success')
      toast.success(`Installed ${name}`, `Added ${name}@${version} to /package.json.`)
      // Warm esm.sh module cache asynchronously when running in browser
      if (typeof fetch === 'function') void fetch(esmWarmUrl(name, version), { mode: 'no-cors' }).catch(() => {})
    } catch (e) {
      toast.error(`Could not install ${name}`, e instanceof Error ? e.message : String(e))
    } finally {
      setBusyPkg(null)
    }
  }

  const remove = async (name: string) => {
    if (locked) { toast.error('/package.json is locked', 'Unlock /package.json before removing packages.'); return }
    setBusyPkg(name)
    try {
      const next = removeDependency(vfs.read('/package.json') ?? '{}', name)
      await vfs.checkpoint(`Before removing ${name}`, 'auto')
      await vfs.write('/package.json', next, { actor: 'user' })
      toast.success(`Removed ${name}`, 'Updated /package.json.')
    } catch (e) {
      toast.error(`Could not remove ${name}`, e instanceof Error ? e.message : String(e))
    } finally {
      setBusyPkg(null)
    }
  }

  const showingSearch = query.trim().length >= 2

  return (
    <div data-package-manager className="flex h-full flex-col">
      <div className="shrink-0 space-y-2 border-b border-line p-2.5">
        <div className="relative">
          <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search npm registry…"
            aria-label="Search npm packages"
            className="h-8 pl-8 pr-7 text-xs"
          />
          {searching && <span className="absolute right-2.5 top-1/2 -translate-y-1/2"><Spinner size={12} /></span>}
        </div>
        {locked && <p className="text-[11px] text-warn">/package.json is locked — unlock to modify dependencies.</p>}
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-2.5">
        {showingSearch ? (
          <div className="space-y-1.5">
            <p className="px-1 text-[10px] font-semibold uppercase tracking-wider text-faint">Registry results</p>
            {error && <p role="alert" className="rounded-lg border border-danger/30 bg-danger/5 p-2 text-xs text-danger">{error}</p>}
            {!searching && !error && results.length === 0 && <p className="px-1 text-xs text-muted">No packages matched “{query.trim()}”.</p>}
            {results.map((pkg) => {
              const cur = installedMap.get(pkg.name)
              return (
                <div key={pkg.name} data-npm-result={pkg.name} className="rounded-xl border border-line bg-bg p-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-mono text-xs font-medium text-fg">{pkg.name}</span>
                        <Badge className="shrink-0 font-mono text-[10px]">{pkg.version}</Badge>
                      </div>
                      {pkg.description && <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted">{pkg.description}</p>}
                    </div>
                    <Button
                      size="xs"
                      variant={cur ? 'secondary' : 'accent'}
                      disabled={locked || busyPkg === pkg.name}
                      onClick={() => void install(pkg.name, pkg.version)}
                      aria-label={cur ? `Update ${pkg.name}` : `Install ${pkg.name}`}
                    >
                      <Plus size={11} />{cur ? 'Update' : 'Install'}
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="space-y-1.5">
            <p className="px-1 text-[10px] font-semibold uppercase tracking-wider text-faint">Quick install</p>
            <div className="space-y-1">
              {POPULAR.filter((p) => !installedMap.has(p.name)).slice(0, 4).map((pkg) => (
                <div key={pkg.name} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-bg px-2.5 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-xs font-medium text-fg">{pkg.name}</p>
                    <p className="truncate text-[11px] text-muted">{pkg.description}</p>
                  </div>
                  <Button
                    size="xs"
                    variant="secondary"
                    disabled={locked || busyPkg === pkg.name}
                    onClick={() => void install(pkg.name, pkg.version)}
                    aria-label={`Install ${pkg.name}`}
                  >
                    <Plus size={11} />Add
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-faint">Installed ({installed.length})</p>
            <span className="font-mono text-[10px] text-faint">esm.sh</span>
          </div>
          {installed.length === 0 ? (
            <div className="flex flex-col items-center gap-1.5 rounded-xl border border-line bg-bg p-4 text-center">
              <Package size={16} className="text-faint" />
              <p className="text-xs text-muted">No dependencies in /package.json yet.</p>
            </div>
          ) : (
            <ul className="space-y-1" data-installed-packages>
              {installed.map((pkg) => (
                <li key={`${pkg.dev ? 'dev:' : ''}${pkg.name}`} data-installed-pkg={pkg.name} className="flex items-center gap-1.5 rounded-lg border border-line bg-bg px-2.5 py-1.5">
                  <span className="min-w-0 flex-1 truncate font-mono text-xs text-fg" title={pkg.name}>{pkg.name}</span>
                  <span className="shrink-0 font-mono text-[10px] text-muted">{pkg.version}</span>
                  {pkg.dev && <Badge className="shrink-0 text-[9px]">dev</Badge>}
                  <a
                    href={esmWarmUrl(pkg.name, pkg.version)}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open ${pkg.name} on esm.sh`}
                    title="Inspect on esm.sh"
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-faint hover:bg-subtle hover:text-fg"
                  >
                    <ExternalLink size={11} />
                  </a>
                  <button
                    type="button"
                    disabled={locked || busyPkg === pkg.name}
                    onClick={() => void remove(pkg.name)}
                    aria-label={`Remove ${pkg.name}`}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-faint hover:bg-danger/10 hover:text-danger disabled:opacity-40"
                  >
                    <Trash2 size={11} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
