import { useEffect, useState } from 'react'
import { Tabs } from '@/ui/primitives'
import { Preview } from '@/ui/preview/Preview'
import { ThemeStudio } from '@/ui/theme/ThemeStudio'
import { HistoryPanel } from './HistoryPanel'
import { ChatPanel } from '@/ui/chat/ChatPanel'
import { TokenInspector } from '@/ui/code/TokenInspector'
import { useChatBus } from '@/store/chatBus'
import { useWorkspace } from '@/store/workspace'
import { useApp } from '@/store/app'
import { cn } from '@/lib/cn'

export type RightTab = 'preview' | 'chat' | 'theme' | 'history' | 'tokens'
const LABEL: Record<RightTab, string> = { preview: 'Preview', chat: 'Chat', theme: 'Theme', history: 'History', tokens: 'Tokens' }

export function RightPanel({ tabs }: { tabs: RightTab[] }) {
  const [tab, setTab] = useState<RightTab>('preview')
  const draft = useChatBus((s) => s.draft)
  const showDiff = useWorkspace((s) => s.showDiff)
  useEffect(() => { if (draft !== null && tabs.includes('chat')) setTab('chat') }, [draft])
  const hasChat = tabs.includes('chat')
  const [themeW, setThemeW] = useState(() => { const v = Number(localStorage.getItem('unq.themeW')); return v >= 220 && v <= 480 ? v : 288 })
  const [themeDrag, setThemeDrag] = useState(false)
  const startThemeDrag = (e: React.PointerEvent) => {
    e.preventDefault()
    const x0 = e.clientX
    const w0 = themeW
    setThemeDrag(true)
    document.body.style.userSelect = 'none'
    document.body.style.cursor = 'col-resize'
    const mv = (ev: PointerEvent) => setThemeW(Math.min(480, Math.max(220, w0 + (x0 - ev.clientX))))
    const up = () => {
      window.removeEventListener('pointermove', mv)
      window.removeEventListener('pointerup', up)
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
      setThemeDrag(false)
      setThemeW((w) => { localStorage.setItem('unq.themeW', String(w)); return w })
    }
    window.addEventListener('pointermove', mv)
    window.addEventListener('pointerup', up)
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Tabs size="sm" className="shrink-0 border-b border-line bg-panel px-2" value={tab} onChange={setTab} items={tabs.map((t) => ({ id: t, label: LABEL[t] }))} />
      <div className="flex min-h-0 flex-1">
        <div className={cn('min-w-0 flex-1', tab !== 'preview' && tab !== 'theme' && 'hidden')}><Preview /></div>
        {tab === 'theme' && (
          <aside style={{ width: themeW }} className="relative shrink-0 overflow-auto border-l border-line bg-panel">
            <div role="separator" aria-label="Resize theme panel" title="Drag to resize · Double-click to reset" data-theme-resize onPointerDown={startThemeDrag} onDoubleClick={() => { setThemeW(288); localStorage.setItem('unq.themeW', '288') }} className="group absolute inset-y-0 -left-[7px] z-20 w-[14px] cursor-col-resize touch-none select-none outline-none focus-visible:bg-accent/10">
              <span aria-hidden="true" className={cn('absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-transparent transition-colors duration-150 group-hover:bg-accent/40', themeDrag && 'bg-accent/60')} />
              <span aria-hidden="true" className={cn('absolute left-1/2 top-1/2 flex h-14 w-[13px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-[3px] rounded-full border border-line bg-raised text-faint opacity-70 shadow-xs-surface transition-all duration-150 group-hover:scale-105 group-hover:border-accent/50 group-hover:text-accent group-hover:opacity-100 group-focus-visible:border-accent/60 group-focus-visible:text-accent group-focus-visible:opacity-100', themeDrag && 'scale-105 border-accent/60 text-accent opacity-100 shadow-glow-accent')}>
                {[0, 1, 2].map((i) => <span key={i} className="h-[3px] w-[3px] rounded-full bg-current" />)}
              </span>
            </div>
            <ThemeStudio />
          </aside>
        )}
        {hasChat && <div className={cn('min-w-0 flex-1', tab !== 'chat' && 'hidden')}><ChatPanel /></div>}
        {tab === 'history' && <div className="min-w-0 flex-1 bg-panel"><HistoryPanel onOpenDiff={(path, before, after, label) => { showDiff({ path, before, after, label }); useApp.getState().setMode('code') }} /></div>}
        {tab === 'tokens' && <div className="min-w-0 flex-1 bg-panel"><TokenInspector /></div>}
      </div>
    </div>
  )
}
