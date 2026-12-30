/**
 * Pure payment state machine.
 * UI timing and ledger side effects stay outside this file so tests can drive it directly.
 */
import type { CommerceRun, CommerceStepId } from '../shared/types'
import type { MachineEvent } from './types'

const STEP_ORDER: CommerceStepId[] = ['rfq', 'quote', 'pay', 'deliver', 'settle']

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

export function applyEvent(run: CommerceRun, event: MachineEvent): CommerceRun {
  switch (event.type) {
    case 'rfq':
      return { ...appendLog(run, event.note, 'rfq'), status: 'running' }
    case 'quote':
      return { ...appendLog(run, event.note, 'quote'), status: 'running' }
    case 'need-approval':
      return { ...appendLog(run, event.note, 'pay'), status: 'awaiting-approval' }
    case 'pay':
      return {
        ...appendLog(run, event.note, 'pay'),
        status: 'running',
        paymentAddress: event.paymentAddress ?? run.paymentAddress,
        txHash: event.txHash ?? run.txHash,
        stealth: event.paymentAddress ? true : run.stealth,
      }
    case 'deliver':
      return { ...appendLog(run, event.note, 'deliver'), status: 'running', delivery: event.delivery }
    case 'settle':
      return { ...appendLog(run, event.note, 'settle'), status: 'done' }
    case 'fail':
      return { ...appendLog(run, event.note), status: 'failed' }
    case 'reject':
      return { ...appendLog(run, event.note), status: 'rejected' }
    default: {
      const exhaustive: never = event
      throw new Error(`unknown event ${(exhaustive as MachineEvent).type}`)
    }
  }
}

export function canAdvance(run: CommerceRun, next: CommerceStepId): boolean {
  if (run.status === 'failed' || run.status === 'rejected' || run.status === 'done') return false
  const current = STEP_ORDER.indexOf(run.step)
  const target = STEP_ORDER.indexOf(next)
  return target === current || target === current + 1
}

export function expectedPath(scenario: CommerceRun['scenario']): CommerceStepId[] {
  return scenario === 'x402' || scenario === 'escrow' ? [...STEP_ORDER] : [...STEP_ORDER]
}
