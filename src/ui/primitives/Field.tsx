import { Children, type ChangeEvent, forwardRef, isValidElement, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes, type ReactNode } from 'react'
import { SelectSheet, type SelectOption } from './SelectSheet'
import { cn } from '@/lib/cn'

const base =
  'w-full rounded-xl border border-line bg-subtle/70 px-3 text-sm text-fg shadow-xs-surface placeholder:text-fg-tertiary transition-all duration-200 hover:border-line-strong focus:border-accent/70 focus:outline-none focus:ring-2 focus:ring-[var(--ring-focus)] focus:ring-offset-2 focus:ring-offset-panel disabled:opacity-50'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...p }, ref) {
  return <input ref={ref} className={cn(base, 'h-10', className)} {...p} />
})

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...p }, ref) {
  return <textarea ref={ref} className={cn(base, 'py-2.5 leading-relaxed resize-none', className)} {...p} />
})

/**
 * Custom select (no native OS dropdown). API-compatible with the old `<select>` wrapper: pass `<option>` / `<optgroup>`
 * children and an `onChange` that reads `e.target.value`.
 */
export function Select({ className, children, value, onChange, disabled, 'aria-label': ariaLabel }: Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value'> & { value?: string | number | readonly string[] }) {
  const options: SelectOption[] = []
  const walk = (nodes: ReactNode, group?: string) => Children.forEach(nodes, (n) => {
    if (!isValidElement(n)) return
    const props = n.props as { value?: string | number; children?: ReactNode; label?: string; disabled?: boolean }
    if (n.type === 'optgroup') walk(props.children, props.label)
    else if (n.type === 'option') {
      const label = typeof props.children === 'string' || typeof props.children === 'number' ? String(props.children) : props.children
      options.push({ value: String(props.value ?? label), label, group, disabled: props.disabled })
    }
  })
  walk(children)
  return <SelectSheet className={className} disabled={disabled} aria-label={ariaLabel ?? 'Select'} value={String(value ?? '')} options={options}
    onChange={(v) => onChange?.({ target: { value: v }, currentTarget: { value: v } } as unknown as ChangeEvent<HTMLSelectElement>)} />
}

export function Label({ children, hint, className, htmlFor }: { children: ReactNode; hint?: ReactNode; className?: string; htmlFor?: string }) {
  return (
    <div className={cn('mb-2 flex items-baseline justify-between', className)}>
      {htmlFor ? <label htmlFor={htmlFor} className="text-xs font-medium text-muted">{children}</label> : <span className="text-xs font-medium text-muted">{children}</span>}
      {hint && <span className="text-[11px] text-faint">{hint}</span>}
    </div>
  )
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label?: string; disabled?: boolean }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-6 w-11 shrink-0 rounded-full border transition-all duration-200 disabled:opacity-40',
        checked ? 'bg-accent border-accent' : 'border-line bg-subtle hover:border-line-strong',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 left-0.5 h-[18px] w-[18px] rounded-full shadow transition-transform duration-200 ease-[cubic-bezier(.22,1,.36,1)]',
          checked ? 'translate-x-5 bg-white' : 'bg-raised ring-1 ring-line',
        )}
      />
    </button>
  )
}
