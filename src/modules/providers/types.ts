import type { AgentRecord, EngineId } from '../shared/types'

export type ProviderEndpoint = {
  baseUrl: string
  model: string
}

export type ProviderEndpoints = {
  openai: ProviderEndpoint
  gemini: ProviderEndpoint
  xai: ProviderEndpoint
}

export type ProviderRequest = {
  agent: AgentRecord
  prompt: string
  apiKey?: string
}

export type ProviderResult = {
  text: string
  providerId: EngineId
}

/** One adapter per model backend. Add a file, register it, done. */
export interface ModelProvider {
  readonly id: EngineId
  readonly label: string
  readonly requiresKey: boolean
  complete(request: ProviderRequest): Promise<ProviderResult>
}

export type EngineReply = {
  text: string
  engineUsed: EngineId
  note: string
}
