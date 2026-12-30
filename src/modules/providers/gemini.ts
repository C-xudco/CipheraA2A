/** REAL HTTP adapter. Browser CORS may block direct calls; router falls back to demo. */
import type { ModelProvider, ProviderRequest, ProviderResult } from './types'

export class GeminiProvider implements ModelProvider {
  readonly id = 'gemini' as const
  readonly label = 'Google Gemini'
  readonly requiresKey = true

  private readonly baseUrl: string
  private readonly model: string

  constructor(baseUrl: string, model: string) {
    this.baseUrl = baseUrl
    this.model = model
  }

  async complete(request: ProviderRequest): Promise<ProviderResult> {
    if (!request.apiKey) throw new Error('Gemini API Key 未配置')
    const url = `${this.baseUrl}/models/${this.model}:generateContent?key=${encodeURIComponent(request.apiKey)}`
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: `你是 ${request.agent.name}，用简体中文简洁回答。\n${request.prompt}` }],
          },
        ],
      }),
    })
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`)
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[]
    }
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
    if (!text) throw new Error('Gemini 返回空内容')
    return { text, providerId: 'gemini' }
  }
}
