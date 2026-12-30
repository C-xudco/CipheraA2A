/**
 * DEMO ledger: balances live in local vault state.
 * A chain adapter would implement the same Ledger interface and broadcast real txs.
 */
import type { AgentRecord } from '../shared/types'
import type { Ledger } from './types'

function round2(value: number): number {
  return Number(value.toFixed(2))
}

export class DemoLedger implements Ledger {
  readonly kind = 'demo-ledger' as const

  settle(
    agents: AgentRecord[],
    buyerId: string,
    sellerId: string,
    amount: number,
    bumpReputation: boolean,
  ): AgentRecord[] {
    return agents.map((agent) => {
      if (agent.id === buyerId) return { ...agent, balance: round2(agent.balance - amount) }
      if (agent.id === sellerId) {
        return {
          ...agent,
          balance: round2(agent.balance + amount),
          reputation: bumpReputation ? agent.reputation + 1 : agent.reputation,
        }
      }
      return agent
    })
  }

  lockEscrow(agents: AgentRecord[], buyerId: string, amount: number): AgentRecord[] {
    return agents.map((agent) =>
      agent.id === buyerId ? { ...agent, balance: round2(agent.balance - amount) } : agent,
    )
  }

  releaseEscrow(agents: AgentRecord[], sellerId: string, amount: number): AgentRecord[] {
    return agents.map((agent) =>
      agent.id === sellerId
        ? {
            ...agent,
            balance: round2(agent.balance + amount),
            reputation: agent.reputation + 1,
          }
        : agent,
    )
  }
}

export function createLedger(kind: 'demo-ledger' | 'chain'): Ledger {
  if (kind === 'demo-ledger') return new DemoLedger()
  throw new Error('chain ledger 尚未实现。请在 payments/ 下新增适配器并在 runtime 注册。')
}
