import type { AgentRecord, EngineId } from '../shared/types'
import { ENGINE_LABEL } from '../shared/types'
import type { ProviderRegistry } from './registry'
import type { EngineReply } from './types'

export async function runAgentEngine(opts: {
  registry: ProviderRegistry
  agent: AgentRecord
  prompt: string
  byok: Partial<Record<Exclude<EngineId, 'demo'>, string>>
}): Promise<EngineReply> {
  const demo = opts.registry.get('demo')

  if (opts.agent.engine === 'demo') {
    const result = await demo.complete({ agent: opts.agent, prompt: opts.prompt })
    return { text: result.text, engineUsed: 'demo', note: '当前使用内置演示引擎，无需 API Key。' }
  }

  const key = opts.byok[opts.agent.engine]?.trim()
  if (!key) {
    const result = await demo.complete({ agent: opts.agent, prompt: opts.prompt })
    return {
      text: result.text,
      engineUsed: 'demo',
      note: `${ENGINE_LABEL[opts.agent.engine]} 尚未在本机配置 Key，已回退到内置演示引擎。加密身份保持不变。`,
    }
  }

  try {
    const provider = opts.registry.get(opts.agent.engine)
    const result = await provider.complete({ agent: opts.agent, prompt: opts.prompt, apiKey: key })
    return {
      text: result.text,
      engineUsed: opts.agent.engine,
      note: `${ENGINE_LABEL[opts.agent.engine]} 已由浏览器直连。API Key 未发送到 CipherA2A 项目服务器，但已随请求发给该厂商。`,
    }
  } catch {
    const result = await demo.complete({ agent: opts.agent, prompt: opts.prompt })
    return {
      text: result.text,
      engineUsed: 'demo',
      note: `${ENGINE_LABEL[opts.agent.engine]} 的 Key 已保存在本机，但浏览器直连可能受 CORS 或网络限制。本次回退演示引擎；身份、会话与声誉均未改变。`,
    }
  }
}
