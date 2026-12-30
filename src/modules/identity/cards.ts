/** REAL crypto: Agent Card canonical payload + ECDSA signature. */
import { bytesToHex, hexToBytes, utf8 } from '../shared/bytes'
import type { AgentCard, AgentRecord } from '../shared/types'
import { importPeerVerifyKey, loadLiveKeys, signBytes, verifyBytes } from './keys'

export function canonicalCardPayload(card: Omit<AgentCard, 'cardSignatureHex'>): string {
  return JSON.stringify({
    id: card.id,
    did: card.did,
    address: card.address,
    name: card.name,
    role: card.role,
    capabilities: card.capabilities,
    pricing: card.pricing,
    protocol: card.protocol,
    engine: card.engine,
    signPubHex: card.signPubHex,
    encPubHex: card.encPubHex,
  })
}

export async function signAgentCard(seed: Uint8Array, agent: AgentRecord): Promise<AgentCard> {
  const live = await loadLiveKeys(seed, agent.id)
  const unsigned: Omit<AgentCard, 'cardSignatureHex'> = {
    ...live.identity,
    name: agent.name,
    role: agent.role,
    capabilities: agent.capabilities,
    pricing: agent.pricing,
    protocol: agent.protocol,
    engine: agent.engine,
    reputation: agent.reputation,
  }
  const signature = await signBytes(live.signKey, utf8(canonicalCardPayload(unsigned)))
  return { ...unsigned, cardSignatureHex: bytesToHex(signature) }
}

export async function verifyAgentCard(card: AgentCard): Promise<boolean> {
  const unsigned: Omit<AgentCard, 'cardSignatureHex'> = {
    id: card.id,
    did: card.did,
    address: card.address,
    signPubHex: card.signPubHex,
    encPubHex: card.encPubHex,
    spendPubHex: card.spendPubHex,
    viewPubHex: card.viewPubHex,
    fingerprint: card.fingerprint,
    name: card.name,
    role: card.role,
    capabilities: card.capabilities,
    pricing: card.pricing,
    protocol: card.protocol,
    engine: card.engine,
    reputation: card.reputation,
  }
  const verifyKey = await importPeerVerifyKey(card.signPubHex)
  return verifyBytes(verifyKey, hexToBytes(card.cardSignatureHex), utf8(canonicalCardPayload(unsigned)))
}
