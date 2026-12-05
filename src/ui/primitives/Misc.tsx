import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'

export function Spinner({ size = 14, className }: { size?: number; className?: string }) {
  return <Loader2 size={size} className={cn('animate-spin-fast', className)} />
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded-md border border-line border-b-2 bg-raised px-1.5 py-px font-mono text-[10px] font-medium text-muted shadow-xs-surface">{children}</kbd>
}

export function Badge({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'accent' | 'success' | 'danger' | 'warn'; className?: string }) {
  const tones = {
    neutral: 'bg-subtle text-muted border-line',
    accent: 'bg-accent/10 text-accent border-accent/25',
    success: 'bg-success/10 text-success border-success/25',
    danger: 'bg-danger/10 text-danger border-danger/25',
    warn: 'bg-warn/10 text-warn border-warn/25',
  }
  return <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide', tones[tone], className)}>{children}</span>
}

export function EmptyState({ icon, title, children }: { icon?: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="flex h-full min-h-40 flex-col items-center justify-center gap-3 p-6 text-center">
      {icon && <div className="grad-soft flex h-12 w-12 items-center justify-center rounded-2xl text-accent shadow-xs-surface ring-1 ring-accent/20">{icon}</div>}
      <p className="text-[15px] font-semibold tracking-tight">{title}</p>
      {children && <div className="max-w-xs text-xs leading-relaxed text-muted">{children}</div>}
    </div>
  )
}

/** Official UnQStudio brand mark (`public/logo.svg`, from https://unqtools.pages.dev/logo.svg). */
export function Logo({ size = 22, className }: { size?: number; className?: string }) {
  return <img src={`${import.meta.env.BASE_URL}logo.svg`} width={size} height={size} alt="UnQStudio logo" decoding="async" draggable={false} className={`shrink-0 rounded-[22%] ${className ?? ''}`} />
}

export function Section({ title, description, children, right }: { title: string; description?: string; children: ReactNode; right?: ReactNode }) {
  return (
    <section className="mb-7">
      <div className="mb-3.5 flex items-start justify-between gap-3">
        <div className="flex gap-2.5">
          <span aria-hidden="true" className="grad-accent mt-0.5 h-4 w-1 shrink-0 rounded-full" />
          <div>
            <h3 className="text-[15px] font-semibold tracking-tight">{title}</h3>
            {description && <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p>}
          </div>
        </div>
        {right}
      </div>
      {children}
    </section>
  )
}
