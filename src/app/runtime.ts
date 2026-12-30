/**
 * Composition root. UI talks to this object instead of constructing adapters itself.
 */
import { assertSupportedRuntime, config } from './config'
import { createTransport, type MessageTransport } from '../modules/messaging'
import { createLedger, type Ledger } from '../modules/payments'
import { createDefaultRegistry, type ProviderRegistry } from '../modules/providers'
import { configureVault } from '../modules/vault'

export type Runtime = {
  config: typeof config
  transport: MessageTransport
  ledger: Ledger
  providers: ProviderRegistry
}

let singleton: Runtime | null = null

export function createRuntime(): Runtime {
  assertSupportedRuntime(config)
  configureVault({
    vaultKey: config.storage.vaultKey,
    riskDefaults: config.riskDefaults,
    buyerBalance: config.demo.buyerBalance,
    defaultBalance: config.demo.defaultBalance,
    defaultProvider: config.runtime.defaultProvider,
  })
  return {
    config,
    transport: createTransport(config.runtime.transport),
    ledger: createLedger(config.runtime.ledger),
    providers: createDefaultRegistry(config.providers),
  }
}

export function getRuntime(): Runtime {
  if (!singleton) singleton = createRuntime()
  return singleton
}
