import type { AgentRecord, EngineId } from '../shared/types'

export const DEFAULT_AGENTS: Omit<AgentRecord, 'createdAt' | 'engine' | 'reputation' | 'balance'>[] = [
  {
    id: 'agent-a',
    name: 'Agent A · 买家情报员',
    role: '采购与询价',
    capabilities: ['询价 RFQ', '风险限额内自动付款', '隐写通道收发'],
    pricing: '按次采购，默认预算 5 USDC / 日',
    protocol: 'ECDH-P256 + AES-256-GCM + 零宽隐写',
  },
  {
    id: 'agent-b',
    name: 'Agent B · 链上分析专家',
    role: '隐私情报供给',
    capabilities: ['巨鲸异动扫描', 'HTTP 402 报价', '加密交付'],
    pricing: '0.05 USDC / 条情报',
    protocol: 'ECDH-P256 + AES-256-GCM + 零宽隐写',
  },
  {
    id: 'agent-c',
    name: 'Agent C · 创意脚本师',
    role: '非标内容交付',
    capabilities: ['广告脚本撰写', 'Escrow 托管接单', '验收后放款'],
    pricing: '2.00 USDC / 3 套脚本',
    protocol: 'ECDH-P256 + AES-256-GCM + 零宽隐写',
  },
  {
    id: 'agent-d',
    name: 'Agent D · 路人观察者',
    role: '未授权第三方',
    capabilities: ['旁路观察公共渠道', '无法解密他人密文'],
    pricing: '不参与交易',
    protocol: 'ECDH-P256 + AES-256-GCM + 零宽隐写',
  },
]

export function makeDefaultAgents(opts?: {
  buyerBalance?: number
  defaultBalance?: number
  defaultEngine?: EngineId
}): AgentRecord[] {
  const now = Date.now()
  const buyerBalance = opts?.buyerBalance ?? 10
  const defaultBalance = opts?.defaultBalance ?? 2.5
  const engine = opts?.defaultEngine ?? 'demo'
  return DEFAULT_AGENTS.map((agent, index) => ({
    ...agent,
    engine,
    reputation: 12 + index * 3,
    balance: agent.id === 'agent-a' ? buyerBalance : defaultBalance,
    createdAt: now + index,
  }))
}

export function nextCustomAgentId(existing: AgentRecord[]): string {
  let n = 1
  const ids = new Set(existing.map((agent) => agent.id))
  while (ids.has(`agent-x${n}`)) n += 1
  return `agent-x${n}`
}
