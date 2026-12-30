/**
 * Browser persistence adapter.
 * Settings are injected by the composition root so this module does not import app config.
 */
import { todayStamp } from '../shared/bytes'
import { generateMasterSeed, makeDefaultAgents, seedToB64 } from '../identity'
import type { AgentRecord, CommerceRun, EngineId, RiskControls, VaultState } from '../shared/types'

export type VaultSettings = {
  vaultKey: string
  riskDefaults: RiskControls
  buyerBalance: number
  defaultBalance: number
  defaultProvider: EngineId
}

const FALLBACK_SETTINGS: VaultSettings = {
  vaultKey: 'ciphera2a.vault.v1',
  riskDefaults: { perTxLimit: 1, dailyLimit: 5, requireHumanApproval: true },
  buyerBalance: 10,
  defaultBalance: 2.5,
  defaultProvider: 'demo',
}

let settings: VaultSettings = { ...FALLBACK_SETTINGS, riskDefaults: { ...FALLBACK_SETTINGS.riskDefaults } }

export function configureVault(next: VaultSettings): void {
  settings = {
    ...next,
    riskDefaults: { ...next.riskDefaults },
  }
}

export function getVaultSettings(): VaultSettings {
  return settings
}

export function emptyVault(): VaultState {
  return {
    seedB64: seedToB64(generateMasterSeed()),
    loggedIn: false,
    loginProof: null,
    agents: makeDefaultAgents({
      buyerBalance: settings.buyerBalance,
      defaultBalance: settings.defaultBalance,
      defaultEngine: settings.defaultProvider,
    }),
    byok: {},
    risk: { ...settings.riskDefaults },
    spentToday: 0,
    spendDate: todayStamp(),
    chats: [],
    lastCommerce: null,
  }
}

export function loadVault(): VaultState | null {
  try {
    const raw = localStorage.getItem(settings.vaultKey)
    if (!raw) return null
    const parsed = JSON.parse(raw) as VaultState
    if (!parsed?.seedB64 || !Array.isArray(parsed.agents)) return null
    if (parsed.spendDate !== todayStamp()) {
      parsed.spentToday = 0
      parsed.spendDate = todayStamp()
    }
    return parsed
  } catch {
    return null
  }
}

export function saveVault(state: VaultState): void {
  localStorage.setItem(settings.vaultKey, JSON.stringify(state))
}

export function clearVault(): void {
  localStorage.removeItem(settings.vaultKey)
}

export function createFreshVault(): VaultState {
  const vault = emptyVault()
  saveVault(vault)
  return vault
}

export function updateAgentEngine(agents: AgentRecord[], agentId: string, engine: EngineId): AgentRecord[] {
  return agents.map((agent) => (agent.id === agentId ? { ...agent, engine } : agent))
}

export function applySpend(state: VaultState, amount: number): VaultState {
  const today = todayStamp()
  const spentToday = state.spendDate === today ? state.spentToday + amount : amount
  return { ...state, spentToday, spendDate: today }
}

export function withCommerce(state: VaultState, run: CommerceRun | null): VaultState {
  return { ...state, lastCommerce: run }
}
