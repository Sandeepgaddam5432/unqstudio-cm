import { useState } from 'react'
import { HelpCircle, Send } from 'lucide-react'
import { Button, Input } from '@/ui/primitives'
import type { ClarificationRequest } from '@/store/chat'

export function ClarificationCard({ request, onAnswer }: { request: ClarificationRequest; onAnswer: (answer: string) => void }) {
  const [draft, setDraft] = useState('')
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const answer = draft.trim()
    if (answer) onAnswer(answer)
  }
  const options = request.options.slice(0, 5)
  return (
    <section data-clarification-card role="group" aria-labelledby="clarification-question" className="mx-auto my-3 max-w-2xl rounded-2xl border border-accent/30 bg-accent/5 p-3.5 shadow-xs-surface sm:p-4">
      <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-accent"><HelpCircle size={14} />Needs your input</div>
      <p id="clarification-question" className="text-sm font-medium leading-relaxed text-fg">{request.question}</p>
      {options.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2" data-clarification-options>
          {options.map((option, i) => <Button key={`${option}-${i}`} size="sm" variant="secondary" data-clarification-option onClick={() => onAnswer(option)}>{option}</Button>)}
        </div>
      )}
      {request.allowCustom && (
        <form onSubmit={submit} className="mt-3 flex gap-2">
          <Input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Your answer" placeholder="Or type your answer…" maxLength={500} className="h-9 min-w-0 text-xs" />
          <Button type="submit" size="sm" variant="primary" disabled={!draft.trim()}><Send size={13} />Answer</Button>
        </form>
      )}
      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="text-[11px] text-muted">The agent will continue after you answer.</p>
        <button type="button" onClick={() => onAnswer('No answer was provided. Choose the safest reasonable default and explain it.')} className="min-h-8 rounded-lg px-2 text-[11px] font-medium text-muted hover:bg-subtle hover:text-fg">Skip</button>
      </div>
    </section>
  )
}
