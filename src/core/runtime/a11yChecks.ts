/** WCAG helpers + static project accessibility & contrast auditor: contrast ratios, AA/AAA verdicts, touch-target and label rules. */
export type RGB = [number, number, number]
export function parseColor(c: string): RGB | null {
  const s = c.trim().toLowerCase()
  let m = /^#([0-9a-f]{3})$/.exec(s); if (m) return [...m[1]].map((h) => parseInt(h + h, 16)) as RGB
  m = /^#([0-9a-f]{6})/.exec(s); if (m) return [0, 2, 4].map((i) => parseInt(m![1].slice(i, i + 2), 16)) as RGB
  const r = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/.exec(s); if (r) return [+r[1], +r[2], +r[3]]
  return null
}
const lin = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
export const luminance = ([r, g, b]: RGB) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
export function contrastRatio(fg: string, bg: string): number | null {
  const a = parseColor(fg); const b = parseColor(bg)
  if (!a || !b) return null
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100
}
export const wcagLevel = (ratio: number, large = false): 'AAA' | 'AA' | 'fail' => (ratio >= (large ? 4.5 : 7) ? 'AAA' : ratio >= (large ? 3 : 4.5) ? 'AA' : 'fail')
export const isLargeText = (px: number, weight: number) => px >= 24 || (px >= 18.66 && weight >= 700)
export const touchTargetOk = (w: number, h: number) => w >= 44 && h >= 44

export interface ContrastCheck {
  label: string
  file: string
  fg: string
  bg: string
  ratio: number
  level: 'AAA' | 'AA' | 'fail'
}

export interface A11yIssue {
  file: string
  line: number
  rule: 'img-alt' | 'button-label' | 'input-label' | 'html-lang' | 'clickable-div' | 'touch-target' | 'contrast'
  severity: 'error' | 'warn'
  wcag: string
  message: string
}

export interface A11yAuditReport {
  score: number
  errors: number
  warnings: number
  contrastChecks: ContrastCheck[]
  issues: A11yIssue[]
}

const TOKEN_PAIRS: ReadonlyArray<{ label: string; fg: string; bg: string }> = [
  { label: 'Body text on background', fg: '--fg', bg: '--bg' },
  { label: 'Body text on surface', fg: '--fg', bg: '--surface' },
  { label: 'Muted text on background', fg: '--muted', bg: '--bg' },
  { label: 'Accent text on accent', fg: '--accent-fg', bg: '--accent' },
]

function extractCssVars(block: string): Record<string, string> {
  const vars: Record<string, string> = {}
  for (const m of block.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;}\n]+)/gi)) {
    const val = m[2]!.trim()
    if (parseColor(val)) vars[m[1]!.toLowerCase()] = val
  }
  return vars
}

function collectCssContrast(file: string, text: string, checks: ContrastCheck[], issues: A11yIssue[]): void {
  const rootMatch = /:root\s*\{([^}]*)\}/.exec(text)
  const darkMatch = /\.dark\s*\{([^}]*)\}/.exec(text)
  const contexts: Array<{ suffix: string; vars: Record<string, string> }> = []
  if (rootMatch) contexts.push({ suffix: 'Light', vars: extractCssVars(rootMatch[1]!) })
  if (darkMatch) contexts.push({ suffix: 'Dark', vars: extractCssVars(darkMatch[1]!) })
  for (const ctx of contexts) {
    for (const pair of TOKEN_PAIRS) {
      const fg = ctx.vars[pair.fg]
      const bg = ctx.vars[pair.bg]
      if (!fg || !bg) continue
      const ratio = contrastRatio(fg, bg)
      if (ratio === null) continue
      const level = wcagLevel(ratio, false)
      const label = `${ctx.suffix} · ${pair.label}`
      checks.push({ label, file, fg, bg, ratio, level })
      if (level === 'fail') {
        issues.push({
          file,
          line: 1,
          rule: 'contrast',
          severity: 'error',
          wcag: '1.4.3',
          message: `${label} (${fg} on ${bg}) has contrast ${ratio}:1 — below WCAG AA 4.5:1.`,
        })
      }
    }
  }
}

const TW_SIZE_PX: Record<string, number> = {
  '3': 12, '4': 16, '5': 20, '6': 24, '7': 28, '8': 32, '9': 36, '10': 40,
}

/** Static accessibility & WCAG contrast audit across project files (CSS, HTML, JSX/TSX). */
export function auditProjectA11y(files: Record<string, string>): A11yAuditReport {
  const contrastChecks: ContrastCheck[] = []
  const issues: A11yIssue[] = []

  for (const [file, text] of Object.entries(files)) {
    if (/^\/(node_modules|dist)\//.test(file)) continue
    if (file.endsWith('.css')) {
      collectCssContrast(file, text, contrastChecks, issues)
      continue
    }
    if (file === '/index.html' || file.endsWith('.html')) {
      const htmlTag = /<html\b([^>]*)>/i.exec(text)
      if (htmlTag && !/\blang\s*=/.test(htmlTag[1] ?? '')) {
        issues.push({ file, line: 1, rule: 'html-lang', severity: 'warn', wcag: '3.1.1', message: '<html> element is missing a lang attribute (e.g. lang="en").' })
      }
    }
    if (!/\.(tsx|jsx|html)$/.test(file)) continue
    const lines = text.split('\n')
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]!
      const lineNo = i + 1

      // 1. <img> without alt attribute
      for (const m of line.matchAll(/<img\b([^>]*?)\/?>/gi)) {
        if (!/\balt\s*=/.test(m[1] ?? '')) {
          issues.push({ file, line: lineNo, rule: 'img-alt', severity: 'error', wcag: '1.1.1', message: '<img> is missing an alt attribute for screen readers.' })
        }
      }

      // 2. Icon-only <button> without aria-label / aria-labelledby / title
      for (const m of line.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)) {
        const attrs = m[1] ?? ''
        const inner = (m[2] ?? '').replace(/<[^>]+>/g, '').replace(/\{[^}]*\}/g, '').trim()
        const hasChildExpr = /\{[^{}]+\}/.test(m[2] ?? '')
        const hasIconChild = /<[A-Z][A-Za-z0-9]*\b|<svg\b/.test(m[2] ?? '')
        if (!inner && !hasChildExpr && hasIconChild && !/\b(aria-label|aria-labelledby|title)\s*=/.test(attrs)) {
          issues.push({ file, line: lineNo, rule: 'button-label', severity: 'error', wcag: '4.1.2', message: 'Icon-only <button> needs an aria-label or visible text.' })
        }
        const hw = /\bh-(\d+)\b.*\bw-(\d+)\b|\bw-(\d+)\b.*\bh-(\d+)\b/.exec(attrs)
        if (hw) {
          const hKey = hw[1] ?? hw[4] ?? ''
          const wKey = hw[2] ?? hw[3] ?? ''
          const hPx = TW_SIZE_PX[hKey]
          const wPx = TW_SIZE_PX[wKey]
          if (hPx && wPx && !touchTargetOk(wPx, hPx) && Math.min(wPx, hPx) < 28) {
            issues.push({ file, line: lineNo, rule: 'touch-target', severity: 'warn', wcag: '2.5.8', message: `Button target (${wPx}×${hPx}px) is below recommended touch-target size.` })
          }
        }
      }

      // 3. <input> without accessible name or id
      for (const m of line.matchAll(/<input\b([^>]*?)\/?>/gi)) {
        const attrs = m[1] ?? ''
        if (/type\s*=\s*["']hidden["']/i.test(attrs)) continue
        if (!/\b(aria-label|aria-labelledby|id|placeholder|title)\s*=/.test(attrs)) {
          issues.push({ file, line: lineNo, rule: 'input-label', severity: 'warn', wcag: '1.3.1', message: '<input> lacks an id, aria-label, or accessible label association.' })
        }
      }

      // 4. Clickable <div> / <span> without keyboard semantics
      for (const m of line.matchAll(/<(div|span)\b([^>]*\bonClick\s*=[^>]*)>/g)) {
        const attrs = m[2] ?? ''
        if (!/\brole\s*=/.test(attrs) && !/\btabIndex\b/.test(attrs)) {
          issues.push({ file, line: lineNo, rule: 'clickable-div', severity: 'warn', wcag: '2.1.1', message: `Clickable <${m[1]}> should be a <button> or include role and keyboard support.` })
        }
      }
    }
  }

  const errors = issues.filter((x) => x.severity === 'error').length
  const warnings = issues.filter((x) => x.severity === 'warn').length
  const score = Math.max(0, Math.min(100, 100 - errors * 14 - warnings * 5))
  return { score, errors, warnings, contrastChecks, issues }
}

/** Human- and AI-readable summary of an A11yAuditReport. */
export function formatA11yReport(r: A11yAuditReport): string {
  const head = `A11y Score: ${r.score}/100 (${r.errors} error${r.errors === 1 ? '' : 's'}, ${r.warnings} warning${r.warnings === 1 ? '' : 's'})`
  const contrastLines = r.contrastChecks.slice(0, 12).map((c) => `- [contrast:${c.level}] ${c.label} (${c.fg} on ${c.bg}) = ${c.ratio}:1`)
  const issueLines = r.issues.slice(0, 25).map((i) => `- [${i.severity}] ${i.file}:${i.line} (WCAG ${i.wcag} · ${i.rule}) ${i.message}`)
  const parts = [head]
  if (contrastLines.length) parts.push('Contrast checks:\n' + contrastLines.join('\n'))
  if (issueLines.length) parts.push('Findings:\n' + issueLines.join('\n'))
  else parts.push('Findings: none — all checked rules passed.')
  return parts.join('\n\n')
}
