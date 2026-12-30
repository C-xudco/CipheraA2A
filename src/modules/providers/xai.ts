/** REAL HTTP adapter. Browser CORS may block direct calls; router falls back to demo. */
import type { ModelProvider, ProviderRequest, ProviderResult } from './types'

export class XaiProvider implements ModelProvider {
  readonly id = 'xai' as const
  readonly label = 'xAI (Grok)'
  readonly requiresKey = true

  private readonly baseUrl: string
  private readonly model: string

  constructor(baseUrl: string, model: string) {
    this.baseUrl = baseUrl
    this.model = model
  }

  async complete(request: ProviderRequest): Promise<ProviderResult> {
    if (!request.apiKey) throw new Error('xAI API Key 未配置')
    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${request.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: 'system', content: `你是 ${request.agent.name}，用简体中文简洁回答。` },
          { role: 'user', content: request.prompt },
        ],
        temperature: 0.4,
      }),
    })
    if (!res.ok) throw new Error(`xAI HTTP ${res.status}`)
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] }
    const text = data.choices?.[0]?.message?.content?.trim()
    if (!text) throw new Error('xAI 返回空内容')
    return { text, providerId: 'xai' }
  }
}
