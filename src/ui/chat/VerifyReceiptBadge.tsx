import { useState } from 'react'
import { Check, ChevronDown, CircleAlert, CircleMinus, ShieldQuestion, Wrench, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Button } from '@/ui/primitives'
import type { ReceiptRow, VerifyReceipt } from '@/core/ai/verifyLoop'

const LABELS: Record<string, string> = { 'Console / Network': 'Console & Network', 'DOM / Layout': 'DOM & Layout', 'Visual check': 'Visual' }
const ROW_ICON = { pass: <Check size={12} className="text-success" />, fail: <X size={12} className="text-danger" />, skip: <CircleMinus size={12} className="text-faint" /> } as const

/** Honest receipt pill: ✓ Verified ONLY when `buildReceipt` says every required check ran and passed. Click to expand each row. */
export function VerifyReceiptBadge({ receipt, onFix }: { receipt: VerifyReceipt; onFix?: (receipt: VerifyReceipt) => void }) {
  const [open, setOpen] = useState(false)
  const s = receipt.status
  const failed = receipt.rows.filter((r: ReceiptRow) => r.state === 'fail')
  const skipped = receipt.rows.filter((r: ReceiptRow) => r.state === 'skip' && r.label !== 'Visual check')
  const tone = s === 'verified' ? 'border-success/35 bg-success/10 text-success' : s === 'needs-attention' ? 'border-warn/40 bg-warn/10 text-warn' : 'border-line bg-subtle text-muted'
  const text = s === 'verified' ? '✓ Verified' : s === 'needs-attention' ? '! Needs attention' : 'Unverified'
  return (
    <div data-verify-receipt={s} className="my-1.5 min-w-0 max-w-full text-xs">
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        <button type="button" aria-expanded={open} aria-label={`${text} — show verification receipt`} onClick={() => setOpen((v) => !v)} data-verify-toggle
          className={cn('press inline-flex min-h-[28px] max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium', tone)}>
          {s === 'needs-attention' ? <CircleAlert size={12} /> : s === 'unverified' ? <ShieldQuestion size={12} /> : null}
          <span className="truncate">{text}</span>
          <ChevronDown size={12} className={cn('shrink-0 transition-transform', open && 'rotate-180')} />
        </button>
        {s === 'needs-attention' && onFix && <Button size="xs" variant="primary" data-verify-fix onClick={() => onFix(receipt)}><Wrench size={11} />Fix with AI</Button>}
      </div>
      {s === 'unverified' && <p className="mt-1 text-muted" data-verify-why>Not verified — skipped: {skipped.map((r) => LABELS[r.label] ?? r.label).join(', ') || 'a required check'}.</p>}
      {s === 'needs-attention' && !open && <p className="mt-1 text-muted">{failed.map((r) => `${LABELS[r.label] ?? r.label}: ${r.value}`).join(' · ')}</p>}
      {open && (
        <ul data-verify-panel className="mt-1.5 min-w-0 divide-y divide-line overflow-hidden rounded-xl border border-line bg-panel">
          {receipt.rows.map((r) => (
            <li key={r.label} data-verify-row={r.state} className="flex min-w-0 items-center gap-2 px-2.5 py-1.5">
              <span className="shrink-0">{ROW_ICON[r.state]}</span>
              <span className="shrink-0 font-medium text-fg-secondary">{LABELS[r.label] ?? r.label}</span>
              <span className="min-w-0 flex-1 truncate text-right tabular-nums text-muted">{r.value}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
