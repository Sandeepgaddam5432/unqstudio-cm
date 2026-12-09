import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DISMISS_VELOCITY, RUBBER_LIMIT, rubberBand, shouldDismiss, velocityOf } from './sheetPhysics'
import { BottomSheet } from './BottomSheet'
import { Button } from './Button'
import { Input, Label, Switch } from './Field'
import { Modal } from './Modal'
import { Segmented, Tabs } from './Tabs'
import { HAPTIC_PATTERNS, haptic, hapticsEnabled, hapticsSupported, setHapticsEnabled } from '@/lib/haptics'
import { keyboardInset, useVisualViewport } from '@/ui/hooks/useVisualViewport'
import { segmentIndex } from '@/ui/workspace/Body'
import CommandPalette from '@/ui/CommandPalette'
import { useApp } from '@/store/app'
import { useWorkspace } from '@/store/workspace'

const scrollIntoViewDescriptor = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollIntoView')
afterEach(() => {
  if (scrollIntoViewDescriptor) Object.defineProperty(Element.prototype, 'scrollIntoView', scrollIntoViewDescriptor)
  else Reflect.deleteProperty(Element.prototype, 'scrollIntoView')
})

describe('shared visual contracts', () => {
  it('uses a solid semantic accent for the primary action', () => {
    render(<Button variant="accent">Primary action</Button>)
    const button = screen.getByRole('button', { name: 'Primary action' })
    expect(button).toHaveClass('bg-accent', 'text-accent-fg')
    expect(button).not.toHaveClass('grad-accent', 'shadow-glow-accent')
  })

  it('uses a solid semantic accent for a checked switch', () => {
    render(<Switch checked onChange={vi.fn()} label="Email updates" />)
    const toggle = screen.getByRole('switch', { name: 'Email updates' })
    expect(toggle).toHaveAttribute('aria-checked', 'true')
    expect(toggle).toHaveClass('bg-accent')
    expect(toggle).not.toHaveClass('grad-accent', 'shadow-glow-accent')
  })

  it('associates visible labels with their form controls', () => {
    render(<div><Label htmlFor="project-name-field">Project name</Label><Input id="project-name-field" /></div>)
    expect(screen.getByLabelText('Project name')).toBe(screen.getByRole('textbox'))
  })

  it('uses a solid semantic accent for the selected tab', () => {
    render(<Tabs items={[{ id: 'general', label: 'General' }, { id: 'privacy', label: 'Privacy' }]} value="privacy" onChange={vi.fn()} />)
    const selected = screen.getByRole('tab', { name: 'Privacy' })
    expect(selected).toHaveAttribute('aria-selected', 'true')
    expect(selected).toHaveClass('text-accent')
    expect(selected.querySelector('span')).toHaveClass('bg-accent')
    expect(selected.querySelector('.grad-accent')).toBeNull()
  })

  it('keeps segmented controls compact with a solid selected state', () => {
    render(<Segmented items={[{ id: 'grid', label: 'Grid' }, { id: 'list', label: 'List' }]} value="list" onChange={vi.fn()} />)
    const group = screen.getByRole('radiogroup')
    const selected = screen.getByRole('radio', { name: 'List' })
    expect(group).toHaveClass('rounded-xl')
    expect(group).not.toHaveClass('rounded-full')
    expect(selected).toHaveClass('rounded-lg', 'text-accent')
  })

  it('uses roving focus and arrow-key selection for tabs and segmented controls', () => {
    const changeTab = vi.fn()
    const tabs = [{ id: 'general', label: 'General' }, { id: 'privacy', label: 'Privacy' }, { id: 'account', label: 'Account' }]
    render(<Tabs items={tabs} value="general" onChange={changeTab} />)
    const general = screen.getByRole('tab', { name: 'General' })
    const privacy = screen.getByRole('tab', { name: 'Privacy' })
    expect(general).toHaveAttribute('tabindex', '0')
    expect(privacy).toHaveAttribute('tabindex', '-1')
    fireEvent.keyDown(general, { key: 'ArrowRight' })
    expect(changeTab).toHaveBeenCalledWith('privacy')
    expect(privacy).toHaveFocus()
    fireEvent.keyDown(privacy, { key: 'End' })
    expect(changeTab).toHaveBeenLastCalledWith('account')

    const changeMode = vi.fn()
    render(<Segmented items={[{ id: 'studio', label: 'Studio' }, { id: 'code', label: 'Code' }]} value="studio" onChange={changeMode} />)
    const studio = screen.getByRole('radio', { name: 'Studio' })
    const code = screen.getByRole('radio', { name: 'Code' })
    fireEvent.keyDown(studio, { key: 'ArrowDown' })
    expect(changeMode).toHaveBeenCalledWith('code')
    expect(code).toHaveFocus()
  })

  it('keeps Command Palette keyboard selection and Escape with a solid selected row', () => {
    Object.defineProperty(Element.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() })
    act(() => {
      useWorkspace.setState({ vfs: null })
      useApp.setState({ paletteOpen: true, settingsOpen: false })
    })
    render(<CommandPalette />)
    const input = screen.getByPlaceholderText(/Search files, actions/)

    fireEvent.change(input, { target: { value: 'settings' } })
    expect(screen.getByRole('button', { name: /Open settings/ })).toBeInTheDocument()
    fireEvent.change(input, { target: { value: '' } })
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    const selected = document.querySelector('[data-i="1"]')!
    expect(selected).toHaveClass('bg-accent/10')
    expect(selected).not.toHaveClass('grad-soft')
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(useApp.getState().settingsOpen).toBe(true)
    expect(useApp.getState().paletteOpen).toBe(false)

    act(() => useApp.setState({ paletteOpen: true }))
    fireEvent.keyDown(screen.getByPlaceholderText(/Search files, actions/), { key: 'Escape' })
    expect(useApp.getState().paletteOpen).toBe(false)
    act(() => useApp.setState({ settingsOpen: false }))
  })

  it('keeps a named dialog and dismisses it on Escape', () => {
    const onClose = vi.fn()
    render(<Modal open onClose={onClose} title="Settings">Content</Modal>)
    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('sheet physics', () => {
  it('follows the finger downward 1:1 and resists upward drags (rubber band)', () => {
    expect(rubberBand(120)).toBe(120)
    expect(rubberBand(0)).toBe(0)
    const up = rubberBand(-300)
    expect(up).toBeLessThan(0)
    expect(Math.abs(up)).toBeLessThan(RUBBER_LIMIT)
    expect(Math.abs(rubberBand(-600))).toBeGreaterThan(Math.abs(rubberBand(-100)))
  })
  it('computes velocity over the trailing window', () => {
    expect(velocityOf([])).toBe(0)
    expect(velocityOf([{ y: 0, t: 0 }, { y: 100, t: 100 }])).toBeCloseTo(1)
    expect(velocityOf([{ y: 0, t: 0 }, { y: 0, t: 500 }, { y: 60, t: 560 }])).toBeCloseTo(1)
  })
  it('dismisses on fast flick or long drag, never on upward or tiny drags', () => {
    expect(shouldDismiss(30, DISMISS_VELOCITY + 0.1, 500)).toBe(true)
    expect(shouldDismiss(200, 0, 500)).toBe(true)
    expect(shouldDismiss(60, 0.1, 500)).toBe(false)
    expect(shouldDismiss(-200, 2, 500)).toBe(false)
  })
})

describe('BottomSheet', () => {
  afterEach(() => { vi.useRealTimers(); document.body.style.overflow = '' })
  it('locks body scroll, exposes a dialog + handle and dismisses on Escape', () => {
    vi.useFakeTimers()
    const onClose = vi.fn()
    render(<BottomSheet open onClose={onClose} title="Pick">content</BottomSheet>)
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(document.body.style.overflow).toBe('hidden')
    expect(document.querySelector('[data-sheet-handle]')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    act(() => { vi.advanceTimersByTime(250) })
    expect(onClose).toHaveBeenCalledTimes(1)
  })
  it('dismisses on backdrop tap and renders nothing when closed', () => {
    vi.useFakeTimers()
    const onClose = vi.fn()
    const { rerender } = render(<BottomSheet open onClose={onClose}>x</BottomSheet>)
    fireEvent.click(document.querySelector('[data-sheet-backdrop]')!)
    act(() => { vi.advanceTimersByTime(250) })
    expect(onClose).toHaveBeenCalled()
    rerender(<BottomSheet open={false} onClose={onClose}>x</BottomSheet>)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('restores the previous body scroll style when closed', () => {
    document.body.style.overflow = 'auto'
    const onClose = vi.fn()
    const { rerender } = render(<BottomSheet open onClose={onClose}>content</BottomSheet>)
    expect(document.body.style.overflow).toBe('hidden')
    rerender(<BottomSheet open={false} onClose={onClose}>content</BottomSheet>)
    expect(document.body.style.overflow).toBe('auto')
  })
})

describe('haptics', () => {
  afterEach(() => { localStorage.clear(); Object.defineProperty(navigator, 'vibrate', { value: undefined, configurable: true }) })
  it('is a safe no-op without navigator.vibrate', () => {
    Object.defineProperty(navigator, 'vibrate', { value: undefined, configurable: true })
    expect(hapticsSupported()).toBe(false)
    expect(haptic('success')).toBe(false)
  })
  it('vibrates with the right pattern, honours the toggle and swallows errors', () => {
    const v = vi.fn(() => true)
    Object.defineProperty(navigator, 'vibrate', { value: v, configurable: true })
    expect(hapticsEnabled()).toBe(false)
    expect(haptic('send')).toBe(false)
    setHapticsEnabled(true)
    expect(haptic('send')).toBe(true)
    expect(v).toHaveBeenCalledWith(HAPTIC_PATTERNS.send)
    setHapticsEnabled(false)
    expect(hapticsEnabled()).toBe(false)
    expect(haptic('tap')).toBe(false)
    setHapticsEnabled(true)
    Object.defineProperty(navigator, 'vibrate', { value: () => { throw new Error('blocked') }, configurable: true })
    expect(haptic('error')).toBe(false)
  })
})

describe('useVisualViewport', () => {
  it('derives keyboard inset and ignores browser-chrome jitter', () => {
    expect(keyboardInset(800, null)).toBe(0)
    expect(keyboardInset(800, { height: 500, offsetTop: 0 })).toBe(300)
    expect(keyboardInset(800, { height: 760, offsetTop: 0 })).toBe(0)
  })
  it('publishes --kb-inset when the visual viewport shrinks', () => {
    const listeners: Record<string, () => void> = {}
    const vv = { height: 800, offsetTop: 0, addEventListener: (e: string, f: () => void) => { listeners[e] = f }, removeEventListener: () => {} }
    Object.defineProperty(window, 'visualViewport', { value: vv, configurable: true })
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
    function Probe() { const s = useVisualViewport(); return <span data-testid="kb">{s.keyboard}</span> }
    render(<Probe />)
    expect(screen.getByTestId('kb').textContent).toBe('0')
    act(() => { vv.height = 480; listeners.resize!() })
    expect(screen.getByTestId('kb').textContent).toBe('320')
    expect(document.documentElement.style.getPropertyValue('--kb-inset')).toBe('320px')
    expect(document.documentElement.hasAttribute('data-keyboard')).toBe(true)
  })
})

describe('mobile segmented nav', () => {
  it('maps tabs to indicator positions', () => {
    expect([segmentIndex('chat'), segmentIndex('preview'), segmentIndex('code')]).toEqual([0, 1, 2])
  })
})
