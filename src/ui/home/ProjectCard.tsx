import { Copy, Download, Eye, MoreHorizontal, Pencil, Pin, PinOff, SlidersHorizontal, Star, Trash2 } from 'lucide-react'
import { Button, Dropdown } from '@/ui/primitives'
import { projectSnapshot } from '@/core/vfs/projects'
import { getAdapter } from '@/core/vfs/idbAdapter'
import { downloadBlob, slugify, timeAgo } from '@/lib/util'
import { useProjects } from '@/store/projects'
import { navigateToProject, useApp } from '@/store/app'
import { toast } from '@/store/toast'
import type { ProjectMeta } from '@/core/vfs/types'

export function ProjectCard({ p, onRename, onDelete }: { p: ProjectMeta; onRename: () => void; onDelete: () => void }) {
  const projects = useProjects()
  const openSettings = useApp((s) => s.openProjectSettings)
  const initial = p.name.trim()[0]?.toUpperCase() ?? '?'
  const exportZip = async () => {
    try {
      const { exportZip: zip } = await import('@/core/vfs/zip')
      downloadBlob(await zip(await projectSnapshot(getAdapter(), p.id), p.name, { scaffold: true }), `${slugify(p.name)}.zip`)
      toast.success('ZIP exported')
    } catch (e) { toast.error('Export failed', e instanceof Error ? e.message : String(e)) }
  }
  return (
    <article data-project-card className="card-lift group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-panel">
      <button type="button" data-project-open onClick={() => navigateToProject(p.id)} aria-label={`Open project ${p.name}`} className="absolute inset-0 z-0 rounded-2xl" />
      <div className="pointer-events-none relative z-10 flex aspect-video items-center justify-center overflow-hidden border-b border-line bg-subtle">
        {p.thumbnail ? <img src={p.thumbnail} alt={`${p.name} preview`} loading="lazy" className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]" /> : <span aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-panel text-xl font-semibold tracking-tight text-fg-secondary">{initial}</span>}
        <button type="button" onClick={() => void projects.update(p.id, { starred: !p.starred, updatedAt: p.updatedAt })} aria-label={p.starred ? `Unstar ${p.name}` : `Star ${p.name}`} aria-pressed={!!p.starred} className="press pointer-events-auto absolute right-2 top-2 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-panel text-muted shadow-xs-surface ring-1 ring-line md:opacity-0 md:transition-opacity md:duration-150 md:focus-visible:opacity-100 md:group-hover:opacity-100"><Star size={15} className={p.starred ? 'fill-accent text-accent' : 'text-muted'} /></button>
      </div>
      <div className="pointer-events-none relative z-10 flex items-start justify-between gap-2 p-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">{p.pinned && <Pin aria-hidden="true" size={11} className="shrink-0 text-accent" />}<h3 title={p.name} className="truncate text-sm font-semibold">{p.name}</h3></div>
          <p className="mt-0.5 text-xs text-muted">Edited {timeAgo(p.updatedAt)}{p.forkOf ? ' · remix' : ''}</p>
        </div>
        <div className="pointer-events-auto relative z-20 md:opacity-0 md:transition-opacity md:duration-150 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
          <Dropdown align="end" width={210} mobileSheet sheetTitle={p.name} trigger={<Button variant="ghost" size="icon" aria-label={`Project actions for ${p.name}`}><MoreHorizontal size={16} /></Button>}
            items={[
              { label: 'Open', icon: <Eye size={14} />, onSelect: () => navigateToProject(p.id) },
              { label: 'Rename', icon: <Pencil size={14} />, onSelect: onRename },
              { label: 'Fork / Remix', icon: <Copy size={14} />, onSelect: async () => { const c = await projects.duplicate(p.id); toast.success('Remixed', c.name) } },
              { label: 'Project settings', icon: <SlidersHorizontal size={14} />, onSelect: () => { navigateToProject(p.id); openSettings() } },
              { label: 'Export ZIP', icon: <Download size={14} />, onSelect: exportZip },
              { label: p.pinned ? 'Unpin' : 'Pin to top', icon: p.pinned ? <PinOff size={14} /> : <Pin size={14} />, onSelect: () => projects.update(p.id, { pinned: !p.pinned, updatedAt: p.updatedAt }) },
              { separator: true },
              { label: 'Delete', icon: <Trash2 size={14} />, danger: true, onSelect: onDelete },
            ]} />
        </div>
      </div>
    </article>
  )
}
