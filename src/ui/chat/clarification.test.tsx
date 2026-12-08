import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { ClarificationCard } from './ClarificationCard'
import { useChat } from '@/store/chat'

describe('ask_user clarification flow', () => {
  it('shows options and submits a custom answer', () => {
    const onAnswer = vi.fn()
    render(<ClarificationCard request={{ id: 'q1', question: 'Which theme should I use?', options: ['Light', 'Dark'], allowCustom: true }} onAnswer={onAnswer} />)
    expect(screen.getByText('Which theme should I use?')).toBeTruthy()
    fireEvent.change(screen.getByRole('textbox', { name: 'Your answer' }), { target: { value: 'Follow system' } })
    fireEvent.click(screen.getByRole('button', { name: 'Answer' }))
    expect(onAnswer).toHaveBeenCalledWith('Follow system')
  })

  it('returns an option selection immediately', () => {
    const onAnswer = vi.fn()
    render(<ClarificationCard request={{ id: 'q2', question: 'Choose a color', options: ['Blue', 'Green'], allowCustom: false }} onAnswer={onAnswer} />)
    fireEvent.click(screen.getByRole('button', { name: 'Green' }))
    expect(onAnswer).toHaveBeenCalledWith('Green')
  })

  it('lets the user skip without supplying an answer', () => {
    const onAnswer = vi.fn()
    render(<ClarificationCard request={{ id: 'q3', question: 'Which approach?', options: [], allowCustom: true }} onAnswer={onAnswer} />)
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    expect(onAnswer).toHaveBeenCalledWith(expect.stringContaining('No answer was provided'))
  })

  it('resolves the waiting tool promise when answered or aborted', async () => {
    useChat.getState().answerClarification('reset')
    const controller = new AbortController()
    const answer = useChat.getState().askClarification({ question: 'Which route?', options: ['/home', '/dashboard'] }, controller.signal)
    expect(useChat.getState().clarification).toMatchObject({ question: 'Which route?', options: ['/home', '/dashboard'] })
    useChat.getState().answerClarification('/dashboard')
    await expect(answer).resolves.toBe('/dashboard')
    expect(useChat.getState().clarification).toBeNull()

    const aborted = useChat.getState().askClarification({ question: 'Continue?' }, controller.signal)
    controller.abort()
    await expect(aborted).resolves.toContain('stopped the run')
    expect(useChat.getState().clarification).toBeNull()
  })
})
