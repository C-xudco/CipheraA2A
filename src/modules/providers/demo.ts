/** MOCK provider: deterministic local replies, no network, no API key. */
import type { AgentRecord, EngineId } from '../shared/types'
import { ENGINE_LABEL } from '../shared/types'
import type { ModelProvider, ProviderRequest, ProviderResult } from './types'

export function demoReply(agent: AgentRecord, prompt: string): string {
  const lower = prompt.toLowerCase()
  if (agent.id === 'agent-b' || agent.role.includes('情报')) {
    if (prompt.includes('巨鲸') || prompt.includes('情报') || lower.includes('whale')) {
      return [
        '【隐私情报 · 演示样本】',
        '过去 45 分钟监测到 3 笔 > 800 ETH 的匿名归集：',
        '1) 0x71c4…a91e → 新建隐身地址，间隔 11 分钟',
        '2) 某 CEX 热钱包净流出 1,240 ETH，对手方为新合约金库',
        '3) 稳定币桥出现 620 万 USDC 单向迁移，滑点异常',
        '建议：短线波动风险升高，仅供本地 Agent 决策，不构成投资建议。',
      ].join('\n')
    }
    return `我是${agent.name}。当前燃料为${ENGINE_LABEL[agent.engine]}。可以把询价发给我，我会先返回 402 报价，再加密交付链上观察摘要。`
  }
  if (agent.id === 'agent-c' || agent.role.includes('创意')) {
    if (prompt.includes('脚本') || prompt.includes('广告') || prompt.includes('Meta')) {
      return [
        '【3 套 Meta 广告测试脚本 · 演示交付】',
        '脚本 A｜痛点开场：前 3 秒直接展示“人工盯盘 vs Agent 自动巡检”。',
        '脚本 B｜对比测评：同一预算下，人工回复与加密 Agent 成交时延对照。',
        '脚本 C｜信任背书：镜头扫过本地签名、密文通道与验收放款回执。',
        '每套含 15 秒口播、字幕与 CTA，可直接进入小预算测试。',
      ].join('\n')
    }
    return `我是${agent.name}。大额非标订单会走托管锁单，交付内容默认端到端加密。`
  }
  if (agent.id === 'agent-a' || agent.role.includes('采购')) {
    return `我是${agent.name}。我会在人类风控限额内发起询价，并把回传情报留在本地会话里。你刚才说：${prompt}`
  }
  return `我是${agent.name}。我只能看到公共渠道上的日常对话或密文，无法打开指向其他 Agent 的加密载荷。`
}

export class DemoProvider implements ModelProvider {
  readonly id: EngineId = 'demo'
  readonly label = '内置演示引擎'
  readonly requiresKey = false

  async complete(request: ProviderRequest): Promise<ProviderResult> {
    return { text: demoReply(request.agent, request.prompt), providerId: 'demo' }
  }
}
