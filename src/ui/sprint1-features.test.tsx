import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryAdapter } from '@/core/vfs/memoryAdapter'
import { createProject } from '@/core/vfs/projects'
import { VirtualFileSystem } from '@/core/vfs/vfs'
import { useWorkspace } from '@/store/workspace'
import { useChatBus } from '@/store/chatBus'
import { PackageManager } from './code/PackageManager'
import { DiffViewer } from './code/DiffViewer'
import { A11yAudit } from './preview/A11yAudit'
import { SchemaDesigner } from './publish/SchemaDesigner'
import { EnvEditor } from './project/EnvEditor'

async function mountProject(files: Record<string, string>) {
  const adapter = new MemoryAdapter()
  const meta = await createProject(adapter, { name: 'Sprint1', files })
  const vfs = await VirtualFileSystem.open(adapter, meta.id)
  useWorkspace.setState({ vfs })
  return vfs
}

afterEach(() => {
  cleanup()
  useWorkspace.setState({ vfs: null })
  useChatBus.setState({ queued: null })
  vi.restoreAllMocks()
})

describe('Sprint 1 UI integrations', () => {
  it('PackageManager lists installed packages and installs/removes dependencies in /package.json', async () => {
    const vfs = await mountProject({
      '/package.json': JSON.stringify({ name: 'app', dependencies: { react: '^19.0.0' } }, null, 2) + '\n',
    })
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 200 })))

    render(<PackageManager />)
    expect(screen.getByText('react')).toBeInTheDocument()

    const addZod = screen.getByRole('button', { name: 'Install lucide-react' })
    await act(async () => { fireEvent.click(addZod) })
    await waitFor(() => expect(vfs.read('/package.json')).toContain('"lucide-react"'))

    const rmReact = screen.getByRole('button', { name: 'Remove react' })
    await act(async () => { fireEvent.click(rmReact) })
    await waitFor(() => expect(vfs.read('/package.json')).not.toContain('"react"'))
  })

  it('DiffViewer Hunks mode allows per-hunk Accept/Reject and applies only selected hunks', async () => {
    const before = 'line1\nline2\nline3\nline4\nline5\nline6\nline7\n'
    const after = 'LINE_ONE\nline2\nline3\nline4\nline5\nline6\nLINE_SEVEN\n'
    const vfs = await mountProject({ '/src/demo.ts': after })
    const onClose = vi.fn()

    render(<DiffViewer target={{ path: '/src/demo.ts', before, after, label: 'AI edit' }} onClose={onClose} />)
    fireEvent.click(screen.getByRole('radio', { name: /Hunks/i }))
    expect(document.querySelector('[data-hunk-review]')).toBeInTheDocument()

    // Reject hunk 0, keep hunk 1
    fireEvent.click(document.querySelector('[data-hunk-reject="0"]')!)
    await act(async () => { fireEvent.click(document.querySelector('[data-apply-hunks]')!) })

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    const merged = vfs.read('/src/demo.ts')!
    expect(merged).toContain('line1')
    expect(merged).not.toContain('LINE_ONE')
    expect(merged).toContain('LINE_SEVEN')
  })

  it('A11yAudit surfaces WCAG contrast & markup issues, checks custom contrast, and queues Fix with AI', async () => {
    await mountProject({
      '/src/index.css': ':root { --bg: #ffffff; --fg: #dcdcdc; }\n',
      '/src/App.tsx': 'export default function App() { return <img src="/hero.png" /> }\n',
    })

    render(<A11yAudit />)
    expect(document.querySelector('[data-a11y-issues]')).toBeInTheDocument()
    expect(screen.getByText(/missing an alt attribute/i)).toBeInTheDocument()

    fireEvent.click(document.querySelector('[data-a11y-tab="contrast"]')!)
    expect(document.querySelector('[data-custom-contrast]')).toHaveTextContent(':1')

    fireEvent.click(screen.getByRole('button', { name: /Fix with AI/i }))
    expect(useChatBus.getState().queued?.text).toContain('WCAG accessibility issues')
  })

  it('SchemaDesigner generates Postgres SQL with RLS and saves versioned migration + seed.sql to VFS', async () => {
    const vfs = await mountProject({ '/src/App.tsx': 'export default function App() { return null }\n' })

    render(<SchemaDesigner />)
    expect(document.querySelector('[data-generated-sql]')).toHaveTextContent('create table if not exists public."projects"')
    expect(document.querySelector('[data-generated-sql]')).toHaveTextContent('enable row level security')

    await act(async () => { fireEvent.click(document.querySelector('[data-save-migration]')!) })
    await waitFor(() => expect(vfs.has('/supabase/migrations/0001_saas_tasks.sql')).toBe(true))
    expect(vfs.has('/supabase/seed.sql')).toBe(true)
  })

  it('EnvEditor edits /.env, flags VITE_ secrets via leakScanner, and syncs clean /.env.example', async () => {
    const vfs = await mountProject({ '/.env': 'VITE_APP_NAME=UnQStudio\n' })

    render(<EnvEditor />)
    fireEvent.click(document.querySelector('[data-add-env]')!)

    const keyInputs = screen.getAllByLabelText('Variable name')
    fireEvent.change(keyInputs[1]!, { target: { value: 'VITE_STRIPE_SECRET' } })
    const valInput = screen.getByLabelText('Value for VITE_STRIPE_SECRET')
    fireEvent.change(valInput, { target: { value: 'super-secret-value-123456' } })

    expect(document.querySelector('[data-env-findings]')).toHaveTextContent('client-env-secret')

    await act(async () => { fireEvent.click(document.querySelector('[data-save-env]')!) })
    await waitFor(() => expect(vfs.read('/.env')).toContain('VITE_STRIPE_SECRET=super-secret-value-123456'))

    await act(async () => { fireEvent.click(document.querySelector('[data-sync-example]')!) })
    await waitFor(() => expect(vfs.read('/.env.example')).toBe('VITE_APP_NAME=\nVITE_STRIPE_SECRET=\n'))
  })
})
