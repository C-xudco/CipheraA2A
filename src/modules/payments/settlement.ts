import { bytesToHex, utf8 } from '../shared/bytes'
import { decryptPacket, encryptMessage, packStego } from '../crypto'
import { loadLiveKeys, signBytes } from '../identity'
import { runAgentEngine, type ProviderRegistry } from '../providers'
import type { AgentRecord, VaultState } from '../shared/types'
import { createStealthAddress } from '../crypto'
import type { PaymentIntent } from './types'

export async function signPaymentIntent(
  seed: Uint8Array,
  buyerId: string,
  payload: PaymentIntent,
): Promise<string> {
  const live = await loadLiveKeys(seed, buyerId)
  const sig = await signBytes(live.signKey, utf8(JSON.stringify(payload)))
  return bytesToHex(sig)
}

export async function prepareStealthPay(seed: Uint8Array, sellerId: string) {
  const seller = await loadLiveKeys(seed, sellerId)
  return createStealthAddress(seller.identity.spendPubHex, seller.identity.viewPubHex)
}

export async function buildDelivery(opts: {
  registry: ProviderRegistry
  seed: Uint8Array
  seller: AgentRecord
  buyer: AgentRecord
  prompt: string
  byok: VaultState['byok']
}): Promise<{ plaintext: string; stego: string; note: string }> {
  const reply = await runAgentEngine({
    registry: opts.registry,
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
