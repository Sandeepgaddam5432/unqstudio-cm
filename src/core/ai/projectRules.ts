import type { VirtualFileSystem } from '@/core/vfs/vfs'

/** Canonical in-project location for durable rules. */
export const PROJECT_RULES_PATH = '/.unq/rules.md'
export const PROJECT_RULES_MAX = 8_000
export const PROJECT_RULE_SECTIONS = ['Conventions', 'Stack', 'Brand', 'Pitfalls'] as const
export type ProjectRuleSection = typeof PROJECT_RULE_SECTIONS[number]

/** Read the VFS file when present; older projects fall back to their Project Knowledge metadata. */
export function readProjectRules(vfs: Pick<VirtualFileSystem, 'read' | 'meta'>): string {
  const file = vfs.read(PROJECT_RULES_PATH)
  const source = file !== undefined ? file : vfs.meta.knowledge ?? ''
  return source.trim().slice(0, PROJECT_RULES_MAX)
}

/** Append one concise, single-line rule under a known heading; duplicate rules are idempotent. */
export function appendProjectRule(current: string, rawRule: string, rawSection: string = 'Conventions'): string {
  const rule = rawRule.replace(/\s+/g, ' ').trim().replace(/^[-*+]\s+/, '')
  if (!rule) throw new Error('A project rule cannot be empty.')
  if (rule.length > 500) throw new Error('A project rule must be 500 characters or fewer.')
  const section: ProjectRuleSection = PROJECT_RULE_SECTIONS.includes(rawSection as ProjectRuleSection) ? rawSection as ProjectRuleSection : 'Conventions'
  const original = current
  const lines = (current.trim() || '# Project rules').split(/\r?\n/)
  const wanted = rule.toLocaleLowerCase()
  if (lines.some((line) => /^\s*[-*+]\s+/.test(line) && line.replace(/^\s*[-*+]\s*/, '').trim().toLocaleLowerCase() === wanted)) return original
  const heading = `## ${section}`
  const start = lines.findIndex((line) => line.trim() === heading)

  if (start < 0) {
    if (lines.length && lines[lines.length - 1]!.trim()) lines.push('')
    lines.push(heading, `- ${rule}`)
  } else {
    let end = lines.findIndex((line, i) => i > start && /^#{1,2}\s/.test(line))
    if (end < 0) end = lines.length
    lines.splice(end, 0, `- ${rule}`)
  }

  const next = `${lines.join('\n').trimEnd()}\n`
  if (next.length > PROJECT_RULES_MAX) throw new Error(`Project rules are limited to ${PROJECT_RULES_MAX} characters.`)
  return next
}
