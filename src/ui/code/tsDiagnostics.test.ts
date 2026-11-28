import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fixPrompt, createTsScheduler, mapDiagnostics } from './tsDiagnostics'
import type { TsDiagnostic } from '@/core/runtime/tsCheck'

const d = (over: Partial<TsDiagnostic> = {}): TsDiagnostic => ({ file: '/src/A.tsx', line: 2, col: 7, code: 2322, message: "Type 'string' is not assignable to type 'number'.\n  detail", severity: 'error', ...over })
const SRC = 'import x from "y"\nconst n: number = "bad"\nexport default n\n'

describe('mapDiagnostics', () => {
  it('maps line/col to document offsets, underlining the identifier, first message line only', () => {
    const [m] = mapDiagnostics(SRC, '/src/A.tsx', [d()])
    expect(m).toMatchObject({ line: 2, col: 7, code: 2322, severity: 'error', message: "Type 'string' is not assignable to type 'number'." })
    expect(SRC.slice(m!.from, m!.to)).toBe('n')
  })
  it('keeps only the edited file, drops suggestions, keeps warnings, sorts by position and clamps bad positions', () => {
    const out = mapDiagnostics(SRC, '/src/A.tsx', [d({ line: 3, col: 16, code: 1 }), d({ file: '/src/B.tsx' }), d({ severity: 'suggestion' }), d({ line: 1, col: 1, severity: 'warning', code: 7 }), d({ line: 99, col: 99, code: 5 })])
    expect(out.map((x) => [x.code, x.severity])).toEqual([[7, 'warning'], [1, 'error'], [5, 'error']])
    expect(out.every((x) => x.from >= 0 && x.to <= SRC.length)).toBe(true)
  })
})

describe('createTsScheduler — debounce + stale cancellation', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })
  it('debounces rapid edits into ONE run after the delay (~600 ms)', async () => {
    const run = vi.fn(async () => 'r'); const apply = vi.fn()
    const s = createTsScheduler({ run, apply })
    s.schedule(); await vi.advanceTimersByTimeAsync(300); s.schedule(); await vi.advanceTimersByTimeAsync(300); s.schedule()
    await vi.advanceTimersByTimeAsync(599); expect(run).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(2); expect(run).toHaveBeenCalledTimes(1); expect(apply).toHaveBeenCalledWith('r')
  })
  it('drops the result of a superseded in-flight check so outdated errors never show', async () => {
    const resolvers: ((v: string) => void)[] = []
    const run = vi.fn(() => new Promise<string>((r) => resolvers.push(r))); const apply = vi.fn()
    const s = createTsScheduler({ run, apply, delay: 600 })
    s.schedule(); await vi.advanceTimersByTimeAsync(600)   // check #1 in flight
    s.schedule(); await vi.advanceTimersByTimeAsync(600)   // user typed again → check #2 starts
    resolvers[1]!('fresh'); await vi.advanceTimersByTimeAsync(0)
    resolvers[0]!('stale'); await vi.advanceTimersByTimeAsync(0)
    expect(apply).toHaveBeenCalledTimes(1); expect(apply).toHaveBeenCalledWith('fresh')
  })
  it('a stale result arriving after a newer schedule() (still pending) is dropped; cancel() drops everything', async () => {
    let res!: (v: string) => void
    const run = vi.fn(() => new Promise<string>((r) => { res = r })); const apply = vi.fn()
    const s = createTsScheduler({ run, apply })
    s.schedule(); await vi.advanceTimersByTimeAsync(600)
    s.schedule(); res('old'); await vi.advanceTimersByTimeAsync(0)
    expect(apply).not.toHaveBeenCalled()
    s.cancel(); await vi.advanceTimersByTimeAsync(2000); expect(run).toHaveBeenCalledTimes(1)
  })
  it('a failing worker never throws into the editor', async () => {
    const apply = vi.fn(); const s = createTsScheduler({ run: async () => { throw new Error('worker down') }, apply })
    s.schedule(); await vi.advanceTimersByTimeAsync(700); expect(apply).not.toHaveBeenCalled()
  })
  it('fires onPending on every schedule so the UI can show "Checking types…"', () => {
    const onPending = vi.fn(); const s = createTsScheduler({ run: async () => 1, apply: () => {}, onPending })
    s.schedule(); s.schedule(); expect(onPending).toHaveBeenCalledTimes(2); s.cancel()
  })
})

describe('fixPrompt (Fix with AI)', () => {
  it('contains file:line:col — TS<code>: message and ±3 surrounding lines with the error line marked', () => {
    const p = fixPrompt('/src/A.tsx', SRC, mapDiagnostics(SRC, '/src/A.tsx', [d()]))
    expect(p).toContain("/src/A.tsx:2:7 — TS2322: Type 'string' is not assignable to type 'number'.")
    expect(p).toContain('   2 ▶| const n: number = "bad"'); expect(p).toContain('   1  | import x from "y"'); expect(p).toContain('   3  | export default n')
  })
})
