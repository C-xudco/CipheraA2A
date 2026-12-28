import { bytesToHex, todayStamp } from './bytes'
import { encryptMessage, decryptPacket } from './e2ee'
import { runAgentEngine } from './engine'
import { loadLiveKeys, signBytes } from './identity'
import { packStego } from './stego'
import { createStealthAddress } from './stealth'
import type { AgentRecord, CommerceRun, EngineId, RiskControls, VaultState } from './types'

export type CommerceContext = {
  vault: VaultState
  seed: Uint8Array
  buyer: AgentRecord
  seller: AgentRecord
}

export function remainingDaily(vault: VaultState): number {
  const spent = vault.spendDate === todayStamp() ? vault.spentToday : 0
  return Math.max(0, vault.risk.dailyLimit - spent)
}

export function evaluateRisk(
  amount: number,
  vault: VaultState,
): { ok: true; needsApproval: boolean } | { ok: false; reason: string } {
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

export async function signPaymentIntent(
  seed: Uint8Array,
  buyerId: string,
  payload: Record<string, string | number>,
): Promise<string> {
  const live = await loadLiveKeys(seed, buyerId)
  const sig = await signBytes(live.signKey, new Uint8Array(new TextEncoder().encode(JSON.stringify(payload))))
  return bytesToHex(sig)
}

export async function buildDelivery(opts: {
  seed: Uint8Array
  seller: AgentRecord
  buyer: AgentRecord
  prompt: string
  byok: VaultState['byok']
}): Promise<{ plaintext: string; stego: string; note: string }> {
  const reply = await runAgentEngine({
    agent: opts.seller,
    prompt: opts.prompt,
    byok: opts.byok,
  })
  const packet = await encryptMessage({
    seed: opts.seed,
    fromId: opts.seller.id,
    fromName: opts.seller.name,
    toId: opts.buyer.id,
    toName: opts.buyer.name,
    plaintext: reply.text,
  })
  const opened = await decryptPacket({
    seed: opts.seed,
    recipientId: opts.buyer.id,
    packet,
  })
  if (!opened.ok) throw new Error(opened.reason)
  return { plaintext: opened.plaintext, stego: packStego(packet), note: reply.note }
}

export function startRun(partial: Omit<CommerceRun, 'id' | 'logs' | 'status' | 'step'>): CommerceRun {
  return {
    ...partial,
    id: `run-${Date.now()}`,
    step: 'rfq',
    status: 'running',
    logs: [`[${new Date().toLocaleTimeString()}] 已创建交易草案：${partial.title}`],
  }
}

export function appendLog(run: CommerceRun, line: string, step?: CommerceRun['step']): CommerceRun {
  return {
    ...run,
    step: step ?? run.step,
    logs: [...run.logs, `[${new Date().toLocaleTimeString()}] ${line}`],
  }
}

export function settleBalances(
  agents: AgentRecord[],
  buyerId: string,
  sellerId: string,
  amount: number,
  bumpReputation: boolean,
): AgentRecord[] {
  return agents.map((agent) => {
    if (agent.id === buyerId) return { ...agent, balance: Number((agent.balance - amount).toFixed(2)) }
    if (agent.id === sellerId) {
      return {
        ...agent,
        balance: Number((agent.balance + amount).toFixed(2)),
        reputation: bumpReputation ? agent.reputation + 1 : agent.reputation,
      }
    }
    return agent
  })
}

export function lockEscrow(agents: AgentRecord[], buyerId: string, amount: number): AgentRecord[] {
  return agents.map((agent) =>
    agent.id === buyerId ? { ...agent, balance: Number((agent.balance - amount).toFixed(2)) } : agent,
  )
}

export function releaseEscrow(
  agents: AgentRecord[],
  sellerId: string,
  amount: number,
): AgentRecord[] {
  return agents.map((agent) =>
    agent.id === sellerId
      ? {
          ...agent,
          balance: Number((agent.balance + amount).toFixed(2)),
          reputation: agent.reputation + 1,
        }
      : agent,
  )
}

export async function prepareStealthPay(seed: Uint8Array, sellerId: string) {
  const seller = await loadLiveKeys(seed, sellerId)
  return createStealthAddress(seller.identity.spendPubHex, seller.identity.viewPubHex)
}

export type { EngineId, RiskControls }
