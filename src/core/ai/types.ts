import type { ProviderDef } from './providers'
import type { ToolCall, ToolSpec } from './tools'

export type Role = 'system' | 'user' | 'assistant'
export type ContentPart = { type: 'text'; text: string } | { type: 'image'; dataUrl: string }
export interface LLMMessage { role: Role; content: string | ContentPart[] }
export interface Usage { inputTokens: number; outputTokens: number; estimated?: boolean }

export type StreamChunk =
  | { type: 'text'; text: string }
  | { type: 'reasoning'; text: string }
  | { type: 'usage'; usage: Usage }
  /** v3.7: a complete native (or XML-fallback) tool call, emitted once its arguments finished streaming. */
  | { type: 'tool-call'; call: ToolCall }
  /** v3.7: the endpoint rejected native tool schemas — the request was transparently re-issued with the XML tool protocol. */
  | { type: 'tool-fallback'; reason: string }

export interface StreamRequest {
  provider: ProviderDef
  model: string
  apiKey?: string
  baseUrl?: string
  messages: LLMMessage[]
  signal?: AbortSignal
  temperature?: number
  maxTokens?: number
  fetchImpl?: typeof fetch
  /** v3.7: declare native tools (all four wire protocols). Omit for plain-text callers — behaviour is unchanged. */
  tools?: ToolSpec[]
  /** v3.7: provider-native messages (assistant tool calls / tool results) appended after `messages` for tool loops. */
  rawMessages?: Record<string, unknown>[]
}

export class ProviderError extends Error {
  constructor(message: string, public status?: number, public hint?: string) {
    super(message)
    this.name = 'ProviderError'
  }
}
