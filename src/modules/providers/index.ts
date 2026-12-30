import { DemoProvider } from './demo'
import { GeminiProvider } from './gemini'
import { OpenAIProvider } from './openai'
import { ProviderRegistry } from './registry'
import type { ProviderEndpoints } from './types'
import { XaiProvider } from './xai'

export type {
  EngineReply,
  ModelProvider,
  ProviderEndpoint,
  ProviderEndpoints,
  ProviderRequest,
  ProviderResult,
} from './types'
export { ProviderRegistry } from './registry'
export { DemoProvider, demoReply } from './demo'
export { OpenAIProvider } from './openai'
export { GeminiProvider } from './gemini'
export { XaiProvider } from './xai'
export { runAgentEngine } from './router'

export function createDefaultRegistry(endpoints: ProviderEndpoints): ProviderRegistry {
  const registry = new ProviderRegistry()
  registry.register(new DemoProvider())
  registry.register(new OpenAIProvider(endpoints.openai.baseUrl, endpoints.openai.model))
  registry.register(new GeminiProvider(endpoints.gemini.baseUrl, endpoints.gemini.model))
  registry.register(new XaiProvider(endpoints.xai.baseUrl, endpoints.xai.model))
  return registry
}
