import type { AgentRecord, CommerceRun, RiskControls } from '../shared/types'

export type LedgerKind = 'demo-ledger' | 'chain'

export type RiskDecision = { ok: true; needsApproval: boolean } | { ok: false; reason: string }

export type PaymentIntent = {
  scheme: 'x402' | 'escrow'
  amount: number
  asset: 'USDC'
  payTo: string
  item: string
}

/** Swap point for a future on-chain settlement adapter. */
export interface Ledger {
  readonly kind: LedgerKind
  settle(
    agents: AgentRecord[],
    buyerId: string,
    sellerId: string,
    amount: number,
    bumpReputation: boolean,
  ): AgentRecord[]
  lockEscrow(agents: AgentRecord[], buyerId: string, amount: number): AgentRecord[]
  releaseEscrow(agents: AgentRecord[], sellerId: string, amount: number): AgentRecord[]
}

export type MachineEvent =
  | { type: 'rfq'; note: string }
  | { type: 'quote'; note: string }
  | { type: 'need-approval'; note: string }
  | { type: 'pay'; note: string; paymentAddress?: string; txHash?: string }
  | { type: 'deliver'; note: string; delivery: string }
  | { type: 'settle'; note: string }
  | { type: 'fail'; note: string }
  | { type: 'reject'; note: string }

export type { AgentRecord, CommerceRun, RiskControls }
