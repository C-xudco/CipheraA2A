import { describe, expect, it } from 'vitest'
import { makeDefaultAgents } from '../src/modules/identity'
import { DemoLedger, applyEvent, evaluateRisk, expectedPath, startRun } from '../src/modules/payments'
import { createStealthAddress, recoverStealthAddress } from '../src/modules/crypto'
import { deriveSecrets, publicIdentity, generateMasterSeed } from '../src/modules/identity'

describe('payment state machine', () => {
  it('walks the x402 happy path to settle', () => {
    let run = startRun({
      scenario: 'x402',
      title: 'intel',
      buyerId: 'agent-a',
      sellerId: 'agent-b',
      amount: 0.05,
      item: 'intel',
    })
    run = applyEvent(run, { type: 'rfq', note: 'rfq' })
    run = applyEvent(run, { type: 'quote', note: '402' })
    run = applyEvent(run, { type: 'pay', note: 'paid', paymentAddress: '0xabc' })
    run = applyEvent(run, { type: 'deliver', note: 'delivered', delivery: 'intel' })
    run = applyEvent(run, { type: 'settle', note: 'accepted' })
    expect(run.status).toBe('done')
    expect(run.step).toBe('settle')
    expect(run.delivery).toBe('intel')
    expect(expectedPath('x402')).toEqual(['rfq', 'quote', 'pay', 'deliver', 'settle'])
  })

  it('pauses escrow for human approval and can reject', () => {
    let run = startRun({
      scenario: 'escrow',
      title: 'scripts',
      buyerId: 'agent-a',
      sellerId: 'agent-c',
      amount: 2,
      item: 'scripts',
    })
    run = applyEvent(run, { type: 'rfq', note: 'rfq' })
    run = applyEvent(run, { type: 'quote', note: 'quote' })
    run = applyEvent(run, { type: 'need-approval', note: 'over limit' })
    expect(run.status).toBe('awaiting-approval')
    run = applyEvent(run, { type: 'reject', note: 'human rejected' })
    expect(run.status).toBe('rejected')
  })

  it('enforces per-tx and daily spend limits', () => {
    const vault = {
      risk: { perTxLimit: 1, dailyLimit: 5, requireHumanApproval: true },
      spentToday: 0,
      spendDate: new Date().toISOString().slice(0, 10),
    }
    expect(evaluateRisk(0.05, vault)).toEqual({ ok: true, needsApproval: false })
    expect(evaluateRisk(2, vault)).toEqual({ ok: true, needsApproval: true })
    expect(evaluateRisk(0.5, { ...vault, spentToday: 4.6 }).ok).toBe(false)
    expect(evaluateRisk(2, { ...vault, risk: { ...vault.risk, requireHumanApproval: false } }).ok).toBe(false)
  })

  it('settles demo ledger balances and bumps reputation', () => {
    const ledger = new DemoLedger()
    const agents = makeDefaultAgents({ buyerBalance: 10, defaultBalance: 2.5 })
    const next = ledger.settle(agents, 'agent-a', 'agent-b', 0.05, true)
    expect(next.find((agent) => agent.id === 'agent-a')?.balance).toBe(9.95)
    expect(next.find((agent) => agent.id === 'agent-b')?.balance).toBe(2.55)
    expect(next.find((agent) => agent.id === 'agent-b')?.reputation).toBe(
      (agents.find((agent) => agent.id === 'agent-b')?.reputation ?? 0) + 1,
    )
  })

  it('locks and releases escrow on the demo ledger', () => {
    const ledger = new DemoLedger()
    const agents = makeDefaultAgents({ buyerBalance: 10, defaultBalance: 2.5 })
    const locked = ledger.lockEscrow(agents, 'agent-a', 2)
    expect(locked.find((agent) => agent.id === 'agent-a')?.balance).toBe(8)
    const released = ledger.releaseEscrow(locked, 'agent-c', 2)
    expect(released.find((agent) => agent.id === 'agent-c')?.balance).toBe(4.5)
  })
})

describe('stealth address', () => {
  it('lets the recipient recover the same one-time address', () => {
    const seed = generateMasterSeed()
    const identity = publicIdentity(seed, 'agent-b')
    const secrets = deriveSecrets(seed, 'agent-b')
    const created = createStealthAddress(identity.spendPubHex, identity.viewPubHex)
    const recovered = recoverStealthAddress(secrets.spendPriv, secrets.viewPriv, created.ephemeralPubHex)
    expect(recovered.stealthAddress).toBe(created.stealthAddress)
    expect(created.stealthAddress).toMatch(/^0x[0-9a-f]{40}$/)
  })
})
