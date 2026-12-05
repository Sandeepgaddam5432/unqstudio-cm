import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-fg text-bg font-semibold shadow-xs-surface hover:opacity-90 hover:-translate-y-px active:opacity-80 active:translate-y-0',
  accent: 'grad-accent text-white font-semibold shadow-glow-accent hover:brightness-110 hover:-translate-y-px active:brightness-95 active:translate-y-0',
  secondary: 'bg-panel/80 text-fg border border-line shadow-xs-surface backdrop-blur hover:border-line-strong hover:bg-raised',
  ghost: 'text-muted hover:text-fg hover:bg-subtle',
  danger: 'bg-danger/10 text-danger border border-danger/30 shadow-xs-surface hover:bg-danger/20',
}
const sizes: Record<ButtonSize, string> = {
  xs: 'h-6 px-2 text-[11px] gap-1 rounded-lg',
  sm: 'h-7 px-2.5 text-xs gap-1.5 rounded-[10px]',
  md: 'h-9 px-3.5 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-5 text-sm gap-2 rounded-2xl',
  icon: 'h-9 w-9 rounded-xl',
  'icon-sm': 'h-7 w-7 rounded-[10px]',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  active?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', active, className, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center font-medium whitespace-nowrap select-none transition-[background,opacity,transform,border-color,color,box-shadow,filter] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 focus-visible:ring-offset-1 focus-visible:ring-offset-panel active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40',
        variants[variant],
        sizes[size],
        active && 'bg-subtle text-fg',
        className,
      )}
      {...rest}
    />
  )
})
