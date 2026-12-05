import { useCallback, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface Props {
  direction?: 'horizontal' | 'vertical'
  initial?: number
  min?: number
  max?: number
  storageKey?: string
  first: ReactNode
  second: ReactNode
  className?: string
  /** Pixel clamps for the first pane (applied on top of the min/max fractions). */
  minPx?: number
  maxPx?: number
  /** v3.1 inset canvas: second pane floats in an 8px depth gutter with 16px radius, hairline border and xl shadow. */
  inset?: boolean
}

/** Resizable two-pane split. `initial` is the fraction (0..1) given to the first pane. */
export function SplitPane({ direction = 'horizontal', initial = 0.5, min = 0.12, max = 0.88, storageKey, first, second, className, minPx, maxPx, inset }: Props) {
  const key = storageKey ? `unq.split.${storageKey}` : null
  const [ratio, setRatio] = useState(() => {
    if (key) {
      const v = Number(localStorage.getItem(key))
      if (v > 0 && v < 1) return v
    }
    return initial
  })
  const box = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)
  const horizontal = direction === 'horizontal'

  const onMove = useCallback(
    (e: PointerEvent) => {
      const r = box.current?.getBoundingClientRect()
      if (!r) return
      const v = horizontal ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height
      const lo = minPx ? Math.max(min, minPx / (horizontal ? r.width : r.height)) : min
      const hi = maxPx ? Math.min(max, maxPx / (horizontal ? r.width : r.height)) : max
      setRatio(Math.min(hi, Math.max(lo, v)))
    },
    [horizontal, min, max, minPx, maxPx],
  )

  const start = (e: React.PointerEvent) => {
    e.preventDefault()
    document.body.style.userSelect = 'none'
    document.body.style.cursor = horizontal ? 'col-resize' : 'row-resize'
    box.current?.classList.add('pointer-events-none-children')
    setDragging(true)
    const up = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', up)
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
      box.current?.classList.remove('pointer-events-none-children')
      setDragging(false)
      setRatio((r) => {
        if (key) localStorage.setItem(key, String(r))
        return r
      })
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', up)
  }

  const onKey = (e: React.KeyboardEvent) => {
    const d = horizontal ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown']
    if (!d.includes(e.key)) return
    e.preventDefault()
    setRatio((r) => Math.min(max, Math.max(min, r + (e.key === d[0] ? -0.02 : 0.02))))
  }

  return (
    <div ref={box} className={cn('flex h-full w-full min-h-0 min-w-0', inset && 'bg-depth', horizontal ? 'flex-row' : 'flex-col', className)}>
      <div style={{ flexBasis: `${ratio * 100}%`, minWidth: minPx && horizontal ? minPx : undefined, maxWidth: maxPx && horizontal ? maxPx : undefined }} data-split-first className={cn('min-h-0 min-w-0 shrink-0 grow-0 overflow-hidden [.pointer-events-none-children_&_iframe]:pointer-events-none', inset && 'bg-base')}>
        {first}
      </div>
      <div
        role="separator"
        tabIndex={0}
        aria-orientation={horizontal ? 'vertical' : 'horizontal'}
        aria-valuenow={Math.round(ratio * 100)}
        aria-valuemin={Math.round(min * 100)}
        aria-valuemax={Math.round(max * 100)}
        aria-label="Resize panels"
        title="Drag to resize · Double-click to reset"
        data-split-handle
        onPointerDown={start}
        onKeyDown={onKey}
        onDoubleClick={() => setRatio(initial)}
        className={cn(
          'group relative z-20 shrink-0 cursor-col-resize touch-none select-none outline-none focus-visible:bg-accent/10',
          horizontal ? 'w-[13px] -mx-[6px]' : 'h-[13px] -my-[6px] cursor-row-resize',
        )}
      >
        <span aria-hidden="true" className={cn('absolute bg-border-depth transition-colors duration-150 group-hover:bg-accent/70 group-focus-visible:bg-accent', dragging && 'bg-accent', horizontal ? 'inset-y-0 left-1/2 w-px -translate-x-1/2' : 'inset-x-0 top-1/2 h-px -translate-y-1/2')} />
        <span aria-hidden="true" className={cn('absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-raised text-faint opacity-70 shadow-xs-surface transition-all duration-150 group-hover:scale-105 group-hover:border-accent/50 group-hover:text-accent group-hover:opacity-100 group-focus-visible:border-accent/60 group-focus-visible:text-accent group-focus-visible:opacity-100', dragging && 'scale-105 border-accent/60 text-accent opacity-100 shadow-glow-accent', horizontal ? 'h-14 w-[13px] flex-col gap-[3px]' : 'h-[13px] w-14 flex-row gap-[3px]')}>
          {[0, 1, 2].map((i) => <span key={i} className="h-[3px] w-[3px] rounded-full bg-current" />)}
        </span>
      </div>
      <div data-split-second className={cn('min-h-0 min-w-0 flex-1 overflow-hidden [.pointer-events-none-children_&_iframe]:pointer-events-none', inset && 'p-2 pl-2')}>{inset ? <div data-inset-frame className="h-full min-h-0 w-full overflow-hidden rounded-2xl border border-border-depth bg-primary shadow-xl-surface">{second}</div> : second}</div>
    </div>
  )
}
