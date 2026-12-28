import { todayStamp } from './bytes'
import { makeDefaultAgents, seedToB64, generateMasterSeed } from './identity'
import type { AgentRecord, CommerceRun, EngineId, RiskControls, VaultState } from './types'

const STORAGE_KEY = 'ciphera2a.vault.v1'

export const DEFAULT_RISK: RiskControls = {
  perTxLimit: 1,
  dailyLimit: 5,
  requireHumanApproval: true,
}

export function emptyVault(): VaultState {
  return {
    seedB64: seedToB64(generateMasterSeed()),
    loggedIn: false,
    loginProof: null,
    agents: makeDefaultAgents(),
    byok: {},
    risk: { ...DEFAULT_RISK },
    spentToday: 0,
    spendDate: todayStamp(),
    chats: [],
    lastCommerce: null,
  }
}

export function loadVault(): VaultState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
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
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function clearVault(): void {
  localStorage.removeItem(STORAGE_KEY)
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
