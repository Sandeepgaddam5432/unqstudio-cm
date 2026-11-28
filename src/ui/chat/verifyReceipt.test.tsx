import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { VerifyReceiptBadge } from './VerifyReceiptBadge'
import { MessageView } from './MessageView'
import { buildReceipt, type VerifyCheck } from '@/core/ai/verifyLoop'
import type { ChatMessage } from '@/store/chat'

const green: VerifyCheck = { build: { ok: true, ms: 140, errors: 0 }, ts: { errors: 0 }, runtime: { consoleErrors: 0, networkFailures: 0 }, dom: { ok: true, issues: 0 }, visual: 'unsupported' }
afterEach(cleanup)
const badge = (c: VerifyCheck, onFix?: () => void) => render(<VerifyReceiptBadge receipt={buildReceipt(c, 1)} onFix={onFix} />).container

describe('VerifyReceiptBadge — honest states only', () => {
  it('verified → green "✓ Verified" pill, no Fix button', () => {
    const c = badge(green, vi.fn())
    expect(c.querySelector('[data-verify-receipt="verified"]')).not.toBeNull()
    expect(screen.getByRole('button', { name: /Verified/ }).textContent).toContain('✓ Verified')
    expect(c.querySelector('[data-verify-fix]')).toBeNull()
  })
  it('needs-attention → amber pill + "Fix with AI" that fires onFix with the receipt', () => {
    const onFix = vi.fn()
    const c = badge({ ...green, ts: { errors: 2 } }, onFix)
    expect(c.querySelector('[data-verify-receipt="needs-attention"]')).not.toBeNull()
    expect(c.textContent).toContain('! Needs attention'); expect(c.textContent).toContain('TypeScript: 2 TS errors')
    fireEvent.click(screen.getByRole('button', { name: /Fix with AI/ }))
    expect(onFix).toHaveBeenCalledTimes(1); expect(onFix.mock.calls[0]![0].status).toBe('needs-attention')
  })
  it('unverified → neutral pill that explains what was skipped', () => {
    const c = badge({ ...green, runtime: null, dom: { ok: false, issues: 0, skipped: 'preview not mounted' } })
    expect(c.querySelector('[data-verify-receipt="unverified"]')).not.toBeNull()
    expect(c.querySelector('[data-verify-why]')!.textContent).toContain('Console & Network'); expect(c.querySelector('[data-verify-why]')!.textContent).toContain('DOM & Layout')
    expect(c.textContent).not.toContain('✓')
  })
  it('zero false-verified: every skipped or failed required check can never render ✓ Verified', () => {
    const variants: VerifyCheck[] = [
      {}, { ...green, build: undefined }, { ...green, build: { ok: false, ms: 1, errors: 1 } }, { ...green, ts: { errors: 0, skipped: 'Workers unavailable' } }, { ...green, ts: undefined },
      { ...green, runtime: null }, { ...green, runtime: { consoleErrors: 1, networkFailures: 0 } }, { ...green, runtime: { consoleErrors: 0, networkFailures: 2 } },
      { ...green, dom: null }, { ...green, dom: { ok: false, issues: 3 } }, { ...green, dom: { ok: true, issues: 0, skipped: 'x' } }, { ...green, visual: 'issues' },
    ]
    for (const v of variants) { const c = badge(v); expect(c.textContent, JSON.stringify(v)).not.toContain('✓ Verified'); expect(c.querySelector('[data-verify-receipt="verified"]')).toBeNull(); cleanup() }
  })
  it('click toggles the expandable receipt with Build / TypeScript / Console & Network / DOM & Layout / Visual rows', () => {
    const c = badge(green)
    expect(c.querySelector('[data-verify-panel]')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Verified/ }))
    const rows = [...c.querySelectorAll('[data-verify-row]')]
    expect(rows.map((r) => r.querySelector('span:nth-child(2)')!.textContent)).toEqual(['Build', 'TypeScript', 'Console & Network', 'DOM & Layout', 'Visual'])
    expect(rows.map((r) => r.getAttribute('data-verify-row'))).toEqual(['pass', 'pass', 'pass', 'pass', 'skip'])
    expect(screen.getByRole('button', { name: /Verified/ })).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(screen.getByRole('button', { name: /Verified/ }))
    expect(c.querySelector('[data-verify-panel]')).toBeNull()
  })
  it('MessageView mounts the badge from the persisted receipt (not while streaming)', () => {
    const m: ChatMessage = { id: 'a', role: 'assistant', text: '', createdAt: 1, mode: 'build', parts: [], ops: [], receipt: buildReceipt(green, 1) }
    expect(render(<MessageView m={m} isLast />).container.querySelector('[data-verify-receipt="verified"]')).not.toBeNull()
    cleanup()
    expect(render(<MessageView m={{ ...m, streaming: true }} isLast />).container.querySelector('[data-verify-receipt]')).toBeNull()
  })
})
