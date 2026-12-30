import { todayStamp } from '../shared/bytes'
import type { RiskControls, VaultState } from '../shared/types'
import type { RiskDecision } from './types'

export function remainingDaily(vault: Pick<VaultState, 'risk' | 'spendDate' | 'spentToday'>): number {
  const spent = vault.spendDate === todayStamp() ? vault.spentToday : 0
  return Math.max(0, vault.risk.dailyLimit - spent)
}

export function evaluateRisk(
  amount: number,
  vault: Pick<VaultState, 'risk' | 'spendDate' | 'spentToday'>,
): RiskDecision {
  if (amount > remainingDaily(vault)) {
    return { ok: false, reason: `超出今日支出上限 ${vault.risk.dailyLimit.toFixed(2)} USDC。` }
  }
  if (amount > vault.risk.perTxLimit) {
    if (vault.risk.requireHumanApproval) return { ok: true, needsApproval: true }
    return {
      ok: false,
      reason: `单笔 ${amount.toFixed(2)} USDC 超过限额 ${vault.risk.perTxLimit.toFixed(2)} USDC，且未开启人类二次确认。`,
    }
  }
  return { ok: true, needsApproval: false }
}

export type { RiskControls }
