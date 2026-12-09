import type { KeyboardEvent, ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface TabItem<T extends string> {
  id: T
  label: ReactNode
  icon?: ReactNode
  badge?: ReactNode
}

export type RovingOrientation = 'horizontal' | 'vertical' | 'both'

function nextOptionIndex(key: string, index: number, length: number, orientation: RovingOrientation): number | null {
  if (index < 0 || length < 2) return null
  if (key === 'Home') return 0
  if (key === 'End') return length - 1
  if (orientation !== 'vertical' && key === 'ArrowRight') return (index + 1) % length
  if (orientation !== 'vertical' && key === 'ArrowLeft') return (index - 1 + length) % length
  if (orientation !== 'horizontal' && key === 'ArrowDown') return (index + 1) % length
  if (orientation !== 'horizontal' && key === 'ArrowUp') return (index - 1 + length) % length
  return null
}

/** Shared roving-tabstop behavior for tablists and single-select radio groups. */
export function onRovingButtonKeyDown<T extends string>(
  event: KeyboardEvent<HTMLButtonElement>,
  items: readonly { id: T }[],
  id: T,
  onChange: (id: T) => void,
  role: 'tab' | 'radio',
  orientation: RovingOrientation = 'horizontal',
) {
  const index = items.findIndex((item) => item.id === id)
  const next = nextOptionIndex(event.key, index, items.length, orientation)
  if (next === null) return
  event.preventDefault()
  onChange(items[next]!.id)
  const groupRole = role === 'tab' ? 'tablist' : 'radiogroup'
  event.currentTarget.closest(`[role="${groupRole}"]`)?.querySelectorAll<HTMLButtonElement>(`[role="${role}"]`)[next]?.focus()
}

export function Tabs<T extends string>({ items, value, onChange, className, size = 'md' }: { items: TabItem<T>[]; value: T; onChange: (id: T) => void; className?: string; size?: 'sm' | 'md' }) {
  return (
    <div role="tablist" aria-orientation="horizontal" className={cn('flex items-center gap-0.5 overflow-x-auto', className)}>
      {items.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          tabIndex={value === t.id ? 0 : -1}
          onClick={() => onChange(t.id)}
          onKeyDown={(event) => onRovingButtonKeyDown(event, items, t.id, onChange, 'tab')}
          className={cn(
            'relative flex shrink-0 items-center gap-1.5 whitespace-nowrap font-medium transition-colors',
            size === 'sm' ? 'h-9 px-3 text-xs sm:h-8 sm:px-2.5' : 'h-10 px-3 text-[13px] sm:h-9',
            value === t.id ? 'font-semibold text-accent' : 'text-muted hover:text-fg',
          )}
        >
          {t.icon}
          {t.label}
          {t.badge}
          {value === t.id && <span aria-hidden="true" className="absolute inset-x-2 -bottom-px h-[2px] rounded-full bg-accent" />}
        </button>
      ))}
    </div>
  )
}

/** Apple-style segmented control with native radio-group keyboard behavior. */
export function Segmented<T extends string>({ items, value, onChange, className, size = 'md' }: { items: TabItem<T>[]; value: T; onChange: (id: T) => void; className?: string; size?: 'sm' | 'md' }) {
  return (
    <div role="radiogroup" aria-orientation="horizontal" className={cn('inline-flex gap-0.5 rounded-xl border border-line bg-subtle p-1 shadow-xs-surface', className)}>
      {items.map((t) => (
        <button
          key={t.id}
          role="radio"
          aria-checked={value === t.id}
          tabIndex={value === t.id ? 0 : -1}
          onClick={() => onChange(t.id)}
          onKeyDown={(event) => onRovingButtonKeyDown(event, items, t.id, onChange, 'radio', 'both')}
          className={cn(
            'flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors duration-150',
            size === 'sm' ? 'h-8 px-3 text-xs' : 'h-9 px-3.5 text-[13px]',
            value === t.id ? 'bg-panel font-semibold text-accent shadow-xs-surface ring-1 ring-line' : 'text-muted hover:text-fg',
          )}
        >
          {t.icon}
          {t.label}
        </button>
      ))}
    </div>
  )
}
