import { beforeEach, describe, expect, it } from 'vitest'
import { activeConfig, utilityConfig } from './aiConfig'
import { useSettings } from './settings'
import { vault } from './vault'

beforeEach(() => { useSettings.setState({ activeProvider: 'ollama', activeModel: 'flagship-big', fastProvider: '', fastModel: '', enabled: {} }) })

describe('smart model routing — utilityConfig()', () => {
  it('inherits the active model when no fast model is set', () => {
    const u = utilityConfig(), a = activeConfig()
    expect(u.provider?.id).toBe('ollama'); expect(u.model).toBe(a.model); expect(u.model).toBe('flagship-big')
  })
  it('uses the configured fast provider/model when it is usable (local provider needs no key)', () => {
    useSettings.setState({ fastProvider: 'ollama', fastModel: 'tiny-fast' })
    const u = utilityConfig()
    expect(u.provider?.id).toBe('ollama'); expect(u.model).toBe('tiny-fast'); expect(u.error).toBeUndefined()
    expect(activeConfig().model).toBe('flagship-big') // flagship untouched
  })
  it('falls back gracefully to the active model when the fast provider has no key or does not exist', () => {
    useSettings.setState({ activeProvider: 'ollama', fastProvider: 'openai', fastModel: 'gpt-mini' })
    expect(vault()).toBeTruthy()
    expect(utilityConfig().model).toBe('flagship-big')
    useSettings.setState({ fastProvider: 'does-not-exist', fastModel: 'x' })
    expect(utilityConfig().model).toBe('flagship-big')
  })
  it('both fields are required — a model without a provider (or vice versa) is ignored', () => {
    useSettings.setState({ fastProvider: '', fastModel: 'orphan' }); expect(utilityConfig().model).toBe('flagship-big')
    useSettings.setState({ fastProvider: 'ollama', fastModel: '' }); expect(utilityConfig().model).toBe('flagship-big')
  })
})
