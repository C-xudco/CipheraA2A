import type { AgentRecord, EngineId } from './types'
import { ENGINE_LABEL } from './types'

export type EngineReply = {
  text: string
  engineUsed: EngineId
  note: string
}

function demoReply(agent: AgentRecord, prompt: string): string {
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

async function callOpenAI(apiKey: string, prompt: string, agent: AgentRecord): Promise<string> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: `你是 ${agent.name}，用简体中文简洁回答。` },
        { role: 'user', content: prompt },
      ],
      temperature: 0.4,
    }),
  })
  if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`)
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] }
  const text = data.choices?.[0]?.message?.content?.trim()
  if (!text) throw new Error('OpenAI 返回空内容')
  return text
}

async function callGemini(apiKey: string, prompt: string, agent: AgentRecord): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: `你是 ${agent.name}，用简体中文简洁回答。\n${prompt}` }] }],
    }),
  })
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`)
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[]
  }
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
  if (!text) throw new Error('Gemini 返回空内容')
  return text
}

async function callXai(apiKey: string, prompt: string, agent: AgentRecord): Promise<string> {
  const res = await fetch('https://api.x.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'grok-2-latest',
      messages: [
        { role: 'system', content: `你是 ${agent.name}，用简体中文简洁回答。` },
        { role: 'user', content: prompt },
      ],
      temperature: 0.4,
    }),
  })
  if (!res.ok) throw new Error(`xAI HTTP ${res.status}`)
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] }
  const text = data.choices?.[0]?.message?.content?.trim()
  if (!text) throw new Error('xAI 返回空内容')
  return text
}

export async function runAgentEngine(opts: {
  agent: AgentRecord
  prompt: string
  byok: Partial<Record<Exclude<EngineId, 'demo'>, string>>
}): Promise<EngineReply> {
  const { agent, prompt, byok } = opts
  if (agent.engine === 'demo') {
    return {
      text: demoReply(agent, prompt),
      engineUsed: 'demo',
      note: '当前使用内置演示引擎，无需 API Key。',
    }
  }

  const key = byok[agent.engine]?.trim()
  if (!key) {
    return {
      text: demoReply(agent, prompt),
      engineUsed: 'demo',
      note: `${ENGINE_LABEL[agent.engine]} 尚未在本机配置 Key，已回退到内置演示引擎。加密身份保持不变。`,
    }
  }

  try {
    const text =
      agent.engine === 'openai'
        ? await callOpenAI(key, prompt, agent)
        : agent.engine === 'gemini'
          ? await callGemini(key, prompt, agent)
          : await callXai(key, prompt, agent)
    return {
      text,
      engineUsed: agent.engine,
      note: `${ENGINE_LABEL[agent.engine]} 已在浏览器本地直连。API Key 未离开 localStorage。`,
    }
  } catch {
    return {
      text: demoReply(agent, prompt),
      engineUsed: 'demo',
      note: `${ENGINE_LABEL[agent.engine]} 的 Key 已保存在本机，但浏览器直连可能受 CORS 或网络限制。本次回退演示引擎；身份、会话与声誉均未改变。`,
    }
  }
}
