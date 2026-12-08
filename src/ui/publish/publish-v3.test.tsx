import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createProject } from '@/core/vfs/projects'
import { MemoryAdapter } from '@/core/vfs/memoryAdapter'
import { VirtualFileSystem } from '@/core/vfs/vfs'
import { useApp } from '@/store/app'
import { useWorkspace } from '@/store/workspace'
import { PublishSheet } from './PublishSheet'

const reset = () => {
  useApp.setState({ publishOpen: false, publishTab: null })
  useWorkspace.setState({ vfs: null })
}

beforeEach(reset)
afterEach(() => { cleanup(); reset() })

describe('Publish & Share surface', () => {
  it('keeps all Publish & Share tabs and uses a restrained SEO preview surface', async () => {
    const adapter = new MemoryAdapter()
    const project = await createProject(adapter, {
      name: 'Publish contract app',
      files: { '/index.html': '<!doctype html><html><head><title>Contract app</title></head><body></body></html>' },
    })
    const vfs = await VirtualFileSystem.open(adapter, project.id)
    useWorkspace.setState({ vfs })
    useApp.setState({ publishOpen: true, publishTab: null })
    render(<PublishSheet />)

    for (const label of ['Publish', 'Share & SEO', 'Download', 'Git', 'Supabase']) {
      expect(screen.getByRole('tab', { name: label })).toBeInTheDocument()
    }
    fireEvent.click(screen.getByRole('tab', { name: 'Share & SEO' }))
    expect(screen.getByLabelText('App title')).toBeInTheDocument()
    expect(screen.getByLabelText('Meta description')).toBeInTheDocument()
    expect(screen.getByLabelText('Favicon')).toBeInTheDocument()

    const preview = document.querySelector('[data-og-preview]')!
    expect(preview).toBeInTheDocument()
    expect(preview.innerHTML).not.toMatch(/bg-gradient|from-fuchsia/i)
  })
})
