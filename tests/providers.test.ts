import { describe, expect, it } from 'vitest'
import { makeDefaultAgents } from '../src/modules/identity'
import { DemoProvider, ProviderRegistry, runAgentEngine } from '../src/modules/providers'

describe('model providers', () => {
  it('registers adapters behind one interface', async () => {
    const registry = new ProviderRegistry()
    registry.register(new DemoProvider())
    const agent = makeDefaultAgents()[1]
    const reply = await runAgentEngine({
      registry,
      agent: { ...agent, engine: 'demo' },
      prompt: '请提供隐私巨鲸异动情报',
      byok: {},
    })
    expect(reply.engineUsed).toBe('demo')
    expect(reply.text).toContain('隐私情报')
  })

  it('falls back to demo when a BYOK provider has no local key', async () => {
    const registry = new ProviderRegistry()
    registry.register(new DemoProvider())
    const agent = { ...makeDefaultAgents()[1], engine: 'openai' as const }
    const reply = await runAgentEngine({
      registry,
      agent,
      prompt: 'hello',
      byok: {},
    })
    expect(reply.engineUsed).toBe('demo')
    expect(reply.note).toContain('回退')
  })
})
