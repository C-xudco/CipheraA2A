/**
 * Single documented runtime config.
 * Secrets never belong here. BYOK keys stay in browser localStorage.
 */
import raw from '../../ciphera2a.config.json'

export type CipherA2AConfig = {
  version: string
  app: {
    name: string
    locale: string
    protocol: string
  }
  runtime: {
    transport: 'local' | 'relay'
    ledger: 'demo-ledger' | 'chain'
    defaultProvider: 'demo' | 'openai' | 'gemini' | 'xai'
  }
  storage: {
    vaultKey: string
  }
  riskDefaults: {
    perTxLimit: number
    dailyLimit: number
    requireHumanApproval: boolean
  }
  demo: {
    buyerBalance: number
    defaultBalance: number
    x402Amount: number
    escrowAmount: number
    stepDelayMs: number
  }
  providers: {
    openai: { baseUrl: string; model: string }
    gemini: { baseUrl: string; model: string }
    xai: { baseUrl: string; model: string }
  }
}

function envOverride(name: string): string | undefined {
  const value = import.meta.env[name]
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

const fileConfig = raw as CipherA2AConfig

export const config: CipherA2AConfig = {
  ...fileConfig,
  runtime: {
    transport:
      (envOverride('VITE_CIPHERA2A_TRANSPORT') as CipherA2AConfig['runtime']['transport']) ??
      fileConfig.runtime.transport,
    ledger:
      (envOverride('VITE_CIPHERA2A_LEDGER') as CipherA2AConfig['runtime']['ledger']) ??
      fileConfig.runtime.ledger,
    defaultProvider:
      (envOverride('VITE_CIPHERA2A_PROVIDER') as CipherA2AConfig['runtime']['defaultProvider']) ??
      fileConfig.runtime.defaultProvider,
  },
}

export function assertSupportedRuntime(current: CipherA2AConfig = config): void {
  if (current.runtime.transport !== 'local') {
    throw new Error(`Transport "${current.runtime.transport}" 尚未接入。V1/V0.2 仅提供 local transport。`)
  }
  if (current.runtime.ledger !== 'demo-ledger') {
    throw new Error(`Ledger "${current.runtime.ledger}" 尚未接入。当前结算层是 demo-ledger。`)
  }
}
