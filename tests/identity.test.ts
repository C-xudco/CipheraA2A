import { describe, expect, it } from 'vitest'
import {
  generateMasterSeed,
  issueChallengeLogin,
  publicIdentity,
  signAgentCard,
  verifyAgentCard,
  verifyLoginProof,
} from '../src/modules/identity'
import { makeDefaultAgents } from '../src/modules/identity/personas'

describe('identity', () => {
  it('derives a stable DID and address from the same seed and persona', () => {
    const seed = generateMasterSeed()
    const first = publicIdentity(seed, 'agent-a')
    const second = publicIdentity(seed, 'agent-a')
    expect(first.did).toBe(second.did)
    expect(first.address).toMatch(/^0x[0-9a-f]{40}$/)
    expect(first.did.startsWith('did:ciphera2a:')).toBe(true)
  })

  it('gives different personas different addresses', () => {
    const seed = generateMasterSeed()
    expect(publicIdentity(seed, 'agent-a').address).not.toBe(publicIdentity(seed, 'agent-b').address)
  })

  it('completes challenge-signature login and verifies the proof', async () => {
    const seed = generateMasterSeed()
    const proof = await issueChallengeLogin(seed)
    expect(proof.verified).toBe(true)
    expect(proof.nonce).toHaveLength(32)
    expect(await verifyLoginProof(proof)).toBe(true)
  })

  it('rejects a tampered login proof', async () => {
    const seed = generateMasterSeed()
    const proof = await issueChallengeLogin(seed)
    const tampered = { ...proof, message: `${proof.message}\nrole:admin` }
    expect(await verifyLoginProof(tampered)).toBe(false)
  })

  it('signs and verifies an Agent Card', async () => {
    const seed = generateMasterSeed()
    const agent = makeDefaultAgents()[0]
    const card = await signAgentCard(seed, agent)
    expect(await verifyAgentCard(card)).toBe(true)
    expect(await verifyAgentCard({ ...card, name: 'tampered' })).toBe(false)
  })
})
