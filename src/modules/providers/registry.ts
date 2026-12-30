import type { EngineId } from '../shared/types'
import type { ModelProvider } from './types'

export class ProviderRegistry {
  private readonly providers = new Map<EngineId, ModelProvider>()

  register(provider: ModelProvider): void {
    this.providers.set(provider.id, provider)
  }

  get(id: EngineId): ModelProvider {
    const provider = this.providers.get(id)
    if (!provider) throw new Error(`未注册的模型提供方: ${id}`)
    return provider
  }

  list(): ModelProvider[] {
    return [...this.providers.values()]
  }
}
