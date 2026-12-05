import { FolderKanban, Home as HomeIcon, MessageSquare } from 'lucide-react'
import { navigateToView, type AppView } from '@/store/app'
import { haptic } from '@/lib/haptics'
import { cn } from '@/lib/cn'

const TABS: { id: AppView; label: string; icon: typeof HomeIcon }[] = [
  { id: 'home', label: 'Home', icon: HomeIcon },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'chats', label: 'Chats', icon: MessageSquare },
]

/** Floating 3-tab pill dock (<768px) shown only on Home / Projects / Chats — never inside a workspace. The indicator follows the pager through `--nav-progress`. */
export function MobileBottomNav({ view }: { view: AppView }) {
  return (
    <nav aria-label="Main" data-mobile-bottom-nav className="pointer-events-none fixed inset-x-0 z-40 flex justify-center" style={{ bottom: 'calc(var(--sab, 0px) + 12px)' }}>
      <div className="glass-pill pointer-events-auto relative flex items-center gap-1 p-1">
        <span aria-hidden="true" data-nav-indicator className="grad-accent absolute left-1 top-1 h-11 w-[88px] rounded-full shadow-glow-accent" style={{ transform: `translate3d(calc(var(--nav-progress, ${TABS.findIndex((t) => t.id === view)}) * 92px),0,0)` }} />
        {TABS.map(({ id, label, icon: Icon }) => {
          const on = view === id
          return (
            <button key={id} data-nav-tab={id} aria-current={on ? 'page' : undefined} onClick={() => { haptic('select'); navigateToView(id) }}
              className={cn('press relative z-10 flex h-11 w-[88px] items-center justify-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors duration-150', on ? 'font-semibold text-white' : 'text-fg-tertiary hover:text-fg-primary')}>
              <Icon size={16} />{label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
