// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { buildAnthropicRequest, buildGeminiRequest, buildOllamaRequest, buildOpenAIRequest, streamChat } from './stream'
import { TOOL_SPECS, toolSpec, type ToolCall } from './tools'
import { runToolLoop } from './agentLoop'
import type { ProviderDef, ProviderKind } from './providers'
import type { StreamChunk, StreamRequest } from './types'
import type { ToolResult } from './toolExecutors'

const prov = (kind: ProviderKind): ProviderDef => ({ id: 'x', name: 'X', kind, baseUrl: 'https://gw.example.com', models: [], blurb: '' })
const enc = new TextEncoder()
const body = (t: string) => new ReadableStream<Uint8Array>({ start(c) { c.enqueue(enc.encode(t)); c.close() } })
const ok = (t: string, seen: { init?: RequestInit }[] = []): typeof fetch => (async (_u: string, init?: RequestInit) => { seen.push({ init }); return new Response(body(t), { status: 200 }) }) as unknown as typeof fetch
const sequence = (...rs: (() => Response)[]): { f: typeof fetch; seen: { init?: RequestInit }[] } => { const seen: { init?: RequestInit }[] = []; let i = 0; return { seen, f: (async (_u: string, init?: RequestInit) => { seen.push({ init }); return rs[Math.min(i++, rs.length - 1)]!() }) as unknown as typeof fetch } }
const req = (kind: ProviderKind, extra: Partial<StreamRequest> = {}): StreamRequest => ({ provider: prov(kind), model: 'm', apiKey: 'K', messages: [{ role: 'system', content: 's' }, { role: 'user', content: 'go' }], ...extra })
const collect = async (r: StreamRequest) => { const out: StreamChunk[] = []; for await (const c of streamChat(r)) out.push(c); return out }
const calls = (cs: StreamChunk[]) => cs.flatMap((c) => (c.type === 'tool-call' ? [c.call] : []))
const bodyOf = (b: { init: RequestInit }) => JSON.parse(String(b.init.body)) as Record<string, unknown>
const SPECS = [toolSpec('read_file')!, toolSpec('grep_search')!]

describe('native tools on the wire — request builders', () => {
  it('plain-text callers are unchanged (no tools key)', () => {
    for (const b of [buildOpenAIRequest, buildAnthropicRequest, buildGeminiRequest, buildOllamaRequest]) expect(JSON.stringify(bodyOf(b(req('openai')))).includes('"tools"')).toBe(false)
  })
  it('openai: tools + tool_choice, rawMessages appended after messages', () => {
    const b = bodyOf(buildOpenAIRequest(req('openai', { tools: SPECS, rawMessages: [{ role: 'tool', tool_call_id: 'c1', content: 'r' }] })))
    expect((b.tools as unknown[]).length).toBe(2); expect(b.tool_choice).toBe('auto')
    expect((b.messages as { role: string }[]).at(-1)?.role).toBe('tool')
  })
  it('anthropic: input_schema tools + raw tool_result message', () => {
    const b = bodyOf(buildAnthropicRequest(req('anthropic', { tools: SPECS, rawMessages: [{ role: 'user', content: [{ type: 'tool_result', tool_use_id: 'c1', content: 'r' }] }] })))
    expect((b.tools as { input_schema: unknown }[])[0]!.input_schema).toBeTruthy()
    expect(JSON.stringify((b.messages as unknown[]).at(-1))).toContain('tool_result')
  })
  it('gemini: functionDeclarations + functionResponse content', () => {
    const b = bodyOf(buildGeminiRequest(req('gemini', { tools: SPECS, rawMessages: [{ role: 'user', parts: [{ functionResponse: { name: 'read_file', response: { result: 'r' } } }] }] })))
    expect(((b.tools as { functionDeclarations: unknown[] }[])[0]!).functionDeclarations).toHaveLength(2)
    expect(JSON.stringify((b.contents as unknown[]).at(-1))).toContain('functionResponse')
  })
  it('ollama: function tools + role:tool message', () => {
    const b = bodyOf(buildOllamaRequest(req('ollama', { tools: SPECS, rawMessages: [{ role: 'tool', tool_name: 'read_file', content: 'r' }] })))
    expect((b.tools as { type: string }[])[0]!.type).toBe('function')
    expect((b.messages as { role: string }[]).at(-1)?.role).toBe('tool')
  })
})

describe('native tools on the wire — stream accumulation (all 4 protocols)', () => {
  it('openai: parallel tool calls streamed in fragments', async () => {
    const ev = (d: unknown) => `data: ${JSON.stringify({ choices: [{ delta: d }] })}\n\n`
    const sse = ev({ tool_calls: [{ index: 0, id: 'a', function: { name: 'read_file', arguments: '{"path":' } }] }) + ev({ tool_calls: [{ index: 1, id: 'b', function: { name: 'grep_search', arguments: '{"pattern":"x"}' } }] }) + ev({ tool_calls: [{ index: 0, function: { arguments: '"/a.ts"}' } }] }) + 'data: [DONE]\n\n'
    const seen: { init?: RequestInit }[] = []
    const cs = await collect(req('openai', { tools: SPECS, fetchImpl: ok(sse, seen) }))
    expect(calls(cs)).toEqual([{ id: 'a', name: 'read_file', args: { path: '/a.ts' } }, { id: 'b', name: 'grep_search', args: { pattern: 'x' } }])
    expect(bodyOf(seen[0] as { init: RequestInit }).tools).toBeTruthy()
  })
  it('anthropic: tool_use block with input_json_delta, emitted at message_stop', async () => {
    const e = (o: unknown) => `data: ${JSON.stringify(o)}\n\n`
    const sse = e({ type: 'message_start', message: { usage: { input_tokens: 4 } } }) + e({ type: 'content_block_start', index: 1, content_block: { type: 'tool_use', id: 'tu1', name: 'read_file' } }) + e({ type: 'content_block_delta', index: 1, delta: { type: 'input_json_delta', partial_json: '{"path":"/x' } }) + e({ type: 'content_block_delta', index: 1, delta: { type: 'input_json_delta', partial_json: '.ts"}' } }) + e({ type: 'message_delta', usage: { output_tokens: 3 } }) + e({ type: 'message_stop' })
    const cs = await collect(req('anthropic', { tools: SPECS, fetchImpl: ok(sse) }))
    expect(calls(cs)).toEqual([{ id: 'tu1', name: 'read_file', args: { path: '/x.ts' } }])
    expect(cs.some((c) => c.type === 'usage')).toBe(true)
  })
  it('gemini: functionCall parts', async () => {
    const sse = `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ functionCall: { name: 'read_file', args: { path: '/g.ts' } } }, { functionCall: { name: 'grep_search', args: { pattern: 'y' } } }] } }] })}\n\n`
    const cs = await collect(req('gemini', { tools: SPECS, fetchImpl: ok(sse) }))
    expect(calls(cs).map((c) => [c.name, c.args])).toEqual([['read_file', { path: '/g.ts' }], ['grep_search', { pattern: 'y' }]])
  })
  it('ollama: message.tool_calls with object arguments', async () => {
    const nd = JSON.stringify({ message: { role: 'assistant', content: '', tool_calls: [{ function: { name: 'read_file', arguments: { path: '/o.ts' } } }] }, done: false }) + '\n' + JSON.stringify({ done: true, prompt_eval_count: 1, eval_count: 1 }) + '\n'
    const cs = await collect(req('ollama', { tools: SPECS, fetchImpl: ok(nd) }))
    expect(calls(cs)).toEqual([{ id: 'call_1', name: 'read_file', args: { path: '/o.ts' } }])
  })
})

describe('XML fallback when the endpoint rejects tool schemas', () => {
  it('re-issues the request WITHOUT native tools, emits tool-fallback and parses <tool> calls from the text', async () => {
    const reject = () => new Response(JSON.stringify({ error: { message: 'This model does not support tools' } }), { status: 400 })
    const text = `data: ${JSON.stringify({ choices: [{ delta: { content: 'Let me look. <tool name="read_file">{"path":"/App.tsx"}</tool>' } }] })}\n\ndata: [DONE]\n\n`
    const { f, seen } = sequence(reject, () => new Response(body(text), { status: 200 }))
    const cs = await collect(req('openai', { tools: SPECS, fetchImpl: f }))
    expect(cs.some((c) => c.type === 'tool-fallback')).toBe(true)
    expect(calls(cs)).toEqual([{ id: 'xml_1', name: 'read_file', args: { path: '/App.tsx' } }])
    const second = bodyOf(seen[1] as { init: RequestInit })
    expect(second.tools).toBeUndefined()
    expect(JSON.stringify(second.messages)).toContain('<tool name=')
    expect(seen).toHaveLength(2)
  })
  it('does NOT swallow unrelated errors (401 stays an error)', async () => {
    const f = (async () => new Response(JSON.stringify({ error: { message: 'bad key' } }), { status: 401 })) as unknown as typeof fetch
    await expect(collect(req('openai', { tools: SPECS, fetchImpl: f }))).rejects.toThrow('bad key')
  })
})

describe('runToolLoop', () => {
  const res = (call: ToolCall, content: string, extra: Partial<ToolResult> = {}): ToolResult => ({ call, ok: true, content, label: `${call.name} done`, ...extra })
  it('executes native calls, feeds results back as wire messages and stops when the model answers', async () => {
    const seenRaw: number[] = []
    let n = 0
    const r = await runToolLoop({
      kind: 'openai', tools: TOOL_SPECS,
      stream: async function* (a) { seenRaw.push(a.rawMessages.length); if (n++ === 0) yield { type: 'tool-call', call: { id: 'c1', name: 'patch_file', args: { path: '/a.ts', patch: 'x' } } }; else yield { type: 'text', text: 'All green.' } },
      exec: async (cs) => cs.map((c) => res(c, 'Patched /a.ts (+1 −0)', { edit: 'applied', path: '/a.ts' })),
    }, { maxSteps: 3 })
    expect(r.status).toBe('answered'); expect(r.applied).toBe(1); expect(r.text).toBe('All green.')
    expect(seenRaw).toEqual([0, 2]) // assistant tool_calls + tool result
    expect(r.steps.some((s) => s.tool === 'patch_file' && s.state === 'done')).toBe(true)
  })
  it('respects maxSteps and aborts immediately', async () => {
    const loop = (abortAfter?: number) => { let n = 0; return runToolLoop({ kind: 'openai', tools: TOOL_SPECS, isAborted: () => abortAfter !== undefined && n >= abortAfter,
      stream: async function* () { n++; yield { type: 'tool-call', call: { id: `c${n}`, name: 'list_files', args: {} } } }, exec: async (cs) => cs.map((c) => res(c, 'x')) }, { maxSteps: 2 }) }
    expect((await loop()).status).toBe('max-steps')
    expect((await loop(1)).status).toBe('aborted')
  })
  it('switches to text-mode history after a tool-fallback', async () => {
    const extras: number[] = []; let n = 0
    const r = await runToolLoop({ kind: 'openai', tools: TOOL_SPECS,
      stream: async function* (a) { extras.push(a.extra.length); if (n++ === 0) { yield { type: 'tool-fallback', reason: 'no tools' }; yield { type: 'text', text: '<tool name="list_files">{}</tool>' }; yield { type: 'tool-call', call: { id: 'xml_1', name: 'list_files', args: {} } } } else yield { type: 'text', text: 'done' } },
      exec: async (cs) => cs.map((c) => res(c, 'files')) }, { maxSteps: 3 })
    expect(r.mode).toBe('xml'); expect(r.status).toBe('answered'); expect(extras).toEqual([0, 2])
  })
})
