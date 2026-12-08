import { describe, expect, it } from 'vitest'
import { appendProjectRule, PROJECT_RULES_MAX, PROJECT_RULES_PATH, readProjectRules } from './projectRules'
import type { VirtualFileSystem } from '@/core/vfs/vfs'

const fake = (file: string | undefined, knowledge?: string) => ({
  read: (path: string) => path === PROJECT_RULES_PATH ? file : undefined,
  meta: { id: 'p', name: 'Test', createdAt: 0, updatedAt: 0, pinned: false, locks: [], historyPtr: -1, knowledge },
}) as unknown as Pick<VirtualFileSystem, 'read' | 'meta'>

describe('persistent project rules', () => {
  it('uses the hidden VFS path and falls back to legacy Project Knowledge only when no file exists', () => {
    expect(PROJECT_RULES_PATH).toBe('/.unq/rules.md')
    expect(readProjectRules(fake(undefined, '  # Legacy rules  '))).toBe('# Legacy rules')
    expect(readProjectRules(fake('# Current rules', '# Old rules'))).toBe('# Current rules')
    expect(readProjectRules(fake(undefined, 'r'.repeat(PROJECT_RULES_MAX + 10))).length).toBe(PROJECT_RULES_MAX)
  })

  it('adds normalized single-line rules to known sections and deduplicates case-insensitively across sections', () => {
    const current = '# Project rules\n\n## Brand\n- Use blue accents.\n'
    const updated = appendProjectRule(current, '  -   Use   pnpm\nfor installs.  ', 'Stack')
    expect(updated).toContain('## Stack\n- Use pnpm for installs.')
    expect(appendProjectRule(updated, 'use PNPM for installs.', 'Conventions')).toBe(updated)
    expect(appendProjectRule(updated, 'Use blue accents.', 'Conventions')).toBe(updated)
  })

  it('defaults unknown sections, rejects empty/oversized rules and enforces the total cap', () => {
    expect(appendProjectRule('', 'Use strict TypeScript', 'Other')).toContain('## Conventions\n- Use strict TypeScript')
    expect(() => appendProjectRule('', '   ')).toThrow('cannot be empty')
    expect(() => appendProjectRule('', 'r'.repeat(501))).toThrow('500 characters')
    expect(() => appendProjectRule('x'.repeat(PROJECT_RULES_MAX - 10), 'short')).toThrow(String(PROJECT_RULES_MAX))
  })
})
