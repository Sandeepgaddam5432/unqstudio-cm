import { uid } from '@/lib/util'
import { getRuntime } from '@/core/runtime'
import { observePreview, type PreviewObservation } from '@/core/runtime/previewAudit'
import { typecheckProject } from '@/core/runtime/typecheck'
import { parseDotEnv } from '@/services/supabase/scaffold'
import { agentStepsToBuild, clampAgentSteps, NATIVE_TOOLS_SYSTEM, runToolLoop, type AgentStep } from '@/core/ai/agentLoop'
import type { BuildStep } from '@/core/ai/buildSteps'
import { buildMessages, type HistoryItem } from '@/core/ai/orchestrator'
import { executeToolCalls, type ToolExecDeps } from '@/core/ai/toolExecutors'
import { TOOL_SPECS } from '@/core/ai/tools'
import { streamChat, withXmlTools } from '@/core/ai/stream'
import { findModel } from '@/core/ai/providers'
import { runVerifyLoop, type VerifyCheck, type VerifyLoopResult } from '@/core/ai/verifyLoop'
import type { OpRecord } from '@/core/ai/apply'
import { useSettings } from './settings'
import { useWorkspace } from './workspace'
import { usePreview } from './preview'
import { activeConfig } from './aiConfig'
import { getPreviewBridge } from './previewPorts'

export interface AutoVerifyCtx {
  originId: string
  /** Resolves once the preview finished (re)building the latest edits. */
  waitBuild: () => Promise<unknown>
  history: () => HistoryItem[]
  isAborted: () => boolean
  onAgent: (steps: BuildStep[]) => void
  onHeal: (h: { attempt: number; max: number; phase: 'waiting' | 'healing' }) => void
  onController: (c: AbortController | null) => void
  onAskUser?: ToolExecDeps['onAskUser']
}
export interface AutoVerifyResult { loop: VerifyLoopResult; ops: OpRecord[]; checkpointAfter?: string; fixedFiles: number }

const SETTLE_MS = 1200

/** Preview observation port shared by the auto-verify and the `inspect_preview` tool (bounded window, instant trigger on error, fast settle). */
export const observeLivePreview = (observeMs: number, isAborted?: () => boolean): Promise<PreviewObservation> =>
  observePreview({
    getConsoleErrors: () => usePreview.getState().runtimeErrors.map((e) => e.message),
    getNetwork: () => usePreview.getState().network,
    runAudit: () => getPreviewBridge()?.requestAudit(5000) ?? Promise.resolve(null),
    observeMs, settleMs: SETTLE_MS, isAborted,
  })

/**
 * v3.7 Edit → Typecheck → Build → Inspect → Fix → ✓ loop. Every round runs the REAL checks (preview esbuild-wasm build, the lazy
 * TypeScript worker, the preview bridge console/network/DOM audit) and builds an honest receipt; failures go to the native
 * tool-calling fixer (`runToolLoop`, XML fallback built in). Locks are enforced by `applyOp`; the pre-turn checkpoint covers Undo.
 */
export async function runAutoVerify(ctx: AutoVerifyCtx): Promise<AutoVerifyResult> {
  const vfs = useWorkspace.getState().vfs!
  const st = useSettings.getState()
  const cfg = activeConfig()
  const amax = clampAgentSteps(st.agentMaxSteps)
  const vision = !!(cfg.provider && findModel(cfg.provider.id, cfg.model)?.vision)
  const live: AgentStep[] = []
  const onStep = (s: AgentStep) => { const i = live.findIndex((x) => x.id === s.id); if (i >= 0) live[i] = s; else live.push(s); ctx.onAgent(agentStepsToBuild(live)) }
  const ops: OpRecord[] = []
  let n = 0
  let fixAborted = false

  const execDeps = (signal: AbortSignal): ToolExecDeps => ({
    vfs, signal, isAborted: () => ctx.isAborted() || signal.aborted, onAskUser: ctx.onAskUser,
    build: async () => {
      const eng = await getRuntime()
      await eng.init()
      const r = await eng.build({ files: vfs.textFiles(), binary: vfs.binaryFiles(), env: parseDotEnv(vfs.read('/.env')) })
      return { ok: r.ok, ms: r.durationMs, errors: r.errors.map((e) => ({ message: e.message, file: e.file, line: e.line })) }
    },
    typecheck: (files) => typecheckProject(files),
    preview: {
      observe: (ms) => observeLivePreview(ms, ctx.isAborted),
      screenshot: () => getPreviewBridge()?.requestScreenshot(6000) ?? Promise.resolve(null),
      vision, visualVerify: st.flags.visualVerify !== false,
    },
  })

  const verify = async (): Promise<{ check: VerifyCheck; problems: string[] }> => {
    const row: AgentStep = { id: `vf${++n}`, tool: 'verify_project', label: 'Verifying build, TypeScript & preview…', state: 'active' }
    onStep(row)
    await ctx.waitBuild()
    const p = usePreview.getState()
    const problems: string[] = []
    const buildOk = p.buildErrors.length === 0 && p.status !== 'error'
    for (const e of p.buildErrors.slice(0, 8)) problems.push(`Build error: ${e.file ? `${e.file}${e.line ? ':' + e.line : ''} ` : ''}${e.message.split('\n')[0]}`)
    const check: VerifyCheck = { build: { ok: buildOk, ms: p.durationMs ?? 0, errors: p.buildErrors.length } }

    const ts = await typecheckProject(vfs.textFiles())
    const tsErrors = ts.diagnostics.filter((d) => d.severity === 'error')
    check.ts = ts.skipped ? { errors: 0, skipped: ts.skipped } : { errors: tsErrors.length, warnings: ts.diagnostics.length - tsErrors.length }
    for (const d of tsErrors.slice(0, 10)) problems.push(`TypeScript: ${d.file}:${d.line}:${d.col} TS${d.code}: ${d.message.split('\n')[0]}`)

    const bridge = getPreviewBridge()
    if (buildOk && p.html && bridge && !ctx.isAborted()) {
      const obs = await observeLivePreview(4000, ctx.isAborted)
      check.runtime = { consoleErrors: obs.consoleErrors.length, networkFailures: obs.failedNetwork.length }
      for (const e of obs.consoleErrors.slice(0, 5)) problems.push(`Console error: ${e.slice(0, 240)}`)
      for (const f of obs.failedNetwork.slice(0, 5)) problems.push(`Network failure: ${f.method} ${f.url} → ${f.status || 'failed'}`)
      const unanswered = obs.findings.some((f) => f.id === 'audit-error')
      const bad = obs.findings.filter((f) => f.severity === 'error')
      check.dom = unanswered ? { ok: false, issues: 0, skipped: 'preview did not answer the audit' } : { ok: bad.length === 0, issues: bad.length }
      for (const f of bad.slice(0, 5)) problems.push(`Preview: ${f.message}`)
    } else {
      check.runtime = null
      check.dom = { ok: false, issues: 0, skipped: buildOk ? 'preview not mounted' : 'build failed' }
    }
    // Honest: a screenshot is only *captured* (by inspect_preview); nothing judges it automatically, so Visual is never 'ok' here.
    check.visual = st.flags.visualVerify === false ? 'skipped' : vision ? 'skipped' : 'unsupported'
    onStep({ ...row, state: problems.length ? 'error' : 'done', label: problems.length ? `Verification found ${problems.length} problem${problems.length === 1 ? '' : 's'}` : 'Verification passed' })
    return { check, problems }
  }

  const fix = async (problems: string[], step: number): Promise<{ applied: number }> => {
    if (!cfg.provider || cfg.error) return { applied: 0 }
    const provider = cfg.provider
    ctx.onHeal({ attempt: step, max: amax, phase: 'healing' })
    const { messages } = buildMessages({
      vfs, mode: 'build', history: ctx.history(), images: [], pinned: useWorkspace.getState().pinned,
      customPrompts: st.customPrompts.filter((c) => c.enabled).map((c) => c.content), includeAllFiles: st.flags.includeAllFiles,
      userText: `Automatic verification (round ${step}) found these problems — fix them:\n${problems.map((x) => `- ${x}`).join('\n')}`,
    })
    messages.splice(1, 0, { role: 'system', content: NATIVE_TOOLS_SYSTEM })
    const ctl = new AbortController()
    ctx.onController(ctl)
    const deps = execDeps(ctl.signal)
    try {
      const res = await runToolLoop({
        kind: provider.kind, tools: TOOL_SPECS, isAborted: () => ctx.isAborted() || ctl.signal.aborted, onStep,
        exec: (calls) => executeToolCalls(calls, deps),
        stream: ({ tools, xml, rawMessages, extra }) => {
          const base = { provider, model: cfg.model, apiKey: cfg.apiKey, baseUrl: cfg.baseUrl, messages: [...messages, ...extra], signal: ctl.signal }
          return streamChat(xml ? withXmlTools({ ...base, tools: TOOL_SPECS }) : { ...base, tools, rawMessages })
        },
      }, { maxSteps: amax })
      if (res.status === 'aborted' || ctl.signal.aborted || ctx.isAborted()) fixAborted = true
      for (const r of res.results) {
        if (r.edit !== 'applied' || !r.path) continue
        const m = /\(\+(\d+) −(\d+)\)/.exec(r.content)
        const op = r.call.name === 'create_file' ? 'create'
          : r.call.name === 'delete_file' ? 'delete'
          : r.call.name === 'patch_file' ? 'patch'
          : (r.call.name === 'update_rules' || r.call.name === 'install_package' || r.call.name === 'remove_package' || r.call.name === 'generate_migration') ? (r.before === undefined ? 'create' : 'update')
          : 'update'
        ops.push({
          id: uid('op'), op, path: r.path, status: 'applied',
          added: r.added ?? Number(m?.[1] ?? 0), removed: r.removed ?? Number(m?.[2] ?? 0),
          before: r.before, after: r.after, detail: r.detail ?? 'Verify-loop fix',
        })
      }
      return { applied: res.applied }
    } catch (e) {
      if ((e as Error).name === 'AbortError' || ctl.signal.aborted || ctx.isAborted()) { fixAborted = true; return { applied: 0 } }
      throw e
    } finally { ctx.onController(null) }
  }

  const loop = await runVerifyLoop({
    verify, fix, isAborted: () => ctx.isAborted() || fixAborted,
    onStep: (s) => ctx.onHeal({ attempt: s.step, max: amax, phase: s.phase === 'fix' ? 'healing' : 'waiting' }),
  }, amax)
  let checkpointAfter: string | undefined
  if (ops.length) checkpointAfter = (await vfs.checkpoint('AI: verify-loop fixes', 'ai')).id
  return { loop, ops, checkpointAfter, fixedFiles: new Set(ops.map((o) => o.path)).size }
}
