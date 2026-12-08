import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MessageView, RecoveryCard } from './MessageView'
import { useChat, type ChatMessage } from '@/store/chat'
import { statusText } from '@/core/ai/resilientStream'
import type { OpRecord } from '@/core/ai/apply'

const op = (o: Partial<OpRecord> & Pick<OpRecord, 'id' | 'path' | 'status'>): OpRecord => ({ op: 'create', added: 0, removed: 0, ...o })
const interrupted = (extra: Partial<ChatMessage> = {}): ChatMessage => ({
  id: 'a1', role: 'assistant', text: '', createdAt: 1, mode: 'build', streaming: false, parts: [],
  ops: [op({ id: 'o1', path: '/src/index.css', status: 'applied' }), op({ id: 'o2', path: '/src/main.tsx', status: 'applied' }), op({ id: 'o3', path: '/src/App.tsx', status: 'interrupted', lines: 148, partial: 'x' }), op({ id: 'o4', path: '/src/old.ts', op: 'delete', status: 'applied' })],
  ...extra,
})
const recover = vi.fn(async () => {})
beforeEach(() => { recover.mockClear(); useChat.setState({ recover, busy: false, messages: [], agent: null }) })
afterEach(cleanup)

describe('RecoveryCard (v3.4 streaming reliability)', () => {
  it('shows the exact saved/total file count (deletes excluded), the interrupted path and streamed line count', () => {
    render(<RecoveryCard m={interrupted()} />)
    const card = screen.getByRole('group', { name: 'Recover interrupted file' })
    expect(card).toHaveAttribute('data-recovery-card')
    expect(within(card).getByText('2/3 files saved')).toBeInTheDocument()
    expect(card.textContent).toContain('/src/App.tsx interrupted at line 148')
    expect(within(card).getByRole('button', { name: /Resume \/src\/App\.tsx/ })).toBeEnabled()
    expect(within(card).getByRole('button', { name: /Retry failed file only/ })).toBeEnabled()
  })
  it('Resume → recover(assistantId, opId, "resume"); Retry failed file only → recover(assistantId, opId, "retry")', () => {
    render(<RecoveryCard m={interrupted()} />)
    fireEvent.click(screen.getByRole('button', { name: /Resume/ }))
    expect(recover).toHaveBeenLastCalledWith('a1', 'o3', 'resume')
    fireEvent.click(screen.getByRole('button', { name: /Retry failed file only/ }))
    expect(recover).toHaveBeenLastCalledWith('a1', 'o3', 'retry')
    expect(recover).toHaveBeenCalledTimes(2)
  })
  it('renders one action pair per interrupted file', () => {
    const m = interrupted({ ops: [op({ id: 'p1', path: '/a.ts', status: 'interrupted', lines: 3 }), op({ id: 'p2', path: '/b.ts', status: 'interrupted', lines: 9 })] })
    render(<RecoveryCard m={m} />)
    expect(screen.getAllByRole('button', { name: /Retry failed file only/ })).toHaveLength(2)
    fireEvent.click(screen.getAllByRole('button', { name: /Retry failed file only/ })[1]!)
    expect(recover).toHaveBeenLastCalledWith('a1', 'p2', 'retry')
  })
  it('buttons are disabled while another request is busy, and the card hides while streaming or when nothing was cut off', () => {
    useChat.setState({ busy: true })
    const { rerender } = render(<RecoveryCard m={interrupted()} />)
    expect(screen.getByRole('button', { name: /Resume \/src\/App\.tsx/ })).toBeDisabled()
    expect(screen.getByRole('button', { name: /Retry failed file only/ })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: /Retry failed file only/ }))
    expect(recover).not.toHaveBeenCalled()
    rerender(<RecoveryCard m={interrupted({ streaming: true })} />)
    expect(screen.queryByRole('group', { name: 'Recover interrupted file' })).toBeNull()
    rerender(<RecoveryCard m={interrupted({ ops: [op({ id: 'z', path: '/ok.ts', status: 'applied' })] })} />)
    expect(screen.queryByRole('group', { name: 'Recover interrupted file' })).toBeNull()
  })
  it('is mounted by MessageView for an interrupted finished turn', () => {
    const { container } = render(<MessageView m={interrupted()} isLast />)
    expect(container.querySelector('[data-recovery-card]')).not.toBeNull()
  })
})

describe('live streaming status line', () => {
  const streaming = (liveStatus?: string) => interrupted({ streaming: true, liveStatus, ops: [], parts: [{ kind: 'text', text: 'Building…' }] })
  it('renders "Writing /src/App.tsx · 148 lines…" while streaming', () => {
    const text = statusText({ phase: 'writing', path: '/src/App.tsx', lines: 148 })
    expect(text).toBe('Writing /src/App.tsx · 148 lines…')
    const { container } = render(<MessageView m={streaming(text)} isLast />)
    const el = container.querySelector('[data-live-status]')!
    expect(el).toHaveAttribute('role', 'status'); expect(el).toHaveAttribute('aria-live', 'polite')
    expect(el.textContent).toBe('Writing /src/App.tsx · 148 lines…')
    expect(el.className).toContain('text-muted')
  })
  it('renders the stalled warning in the warn tone and never when not streaming', () => {
    const text = statusText({ phase: 'stalled', reason: 'stall', path: '/src/App.tsx', lines: 148, attempt: 1, max: 2 })
    expect(text).toMatch(/^Stream stalled at line 148 of \/src\/App\.tsx — resuming/)
    const a = render(<MessageView m={streaming(text)} isLast />)
    const el = a.container.querySelector('[data-live-status]')!
    expect(el.textContent).toMatch(/^Stream stalled/); expect(el.className).toContain('text-warn')
    a.unmount()
    const b = render(<MessageView m={{ ...streaming(text), streaming: false }} isLast />)
    expect(b.container.querySelector('[data-live-status]')).toBeNull()
  })
})
