/**
 * Messaging session: encrypt -> optional stego pack -> transport.send -> recipient decrypt.
 * Crypto stays in the crypto module; this file only orchestrates delivery.
 */
import { decryptPacket, encryptMessage, packStego, randomCoverText } from '../crypto'
import type { DecryptResult, EncryptedPacket } from '../shared/types'
import type { MessageTransport, TransportEnvelope } from './types'

export type SendResult = {
  packet: EncryptedPacket
  stego: string
  envelope: TransportEnvelope
  opened: DecryptResult
}

export async function sendEncryptedMessage(opts: {
  transport: MessageTransport
  seed: Uint8Array
  fromId: string
  fromName: string
  toId: string
  toName: string
  plaintext: string
  mode?: 'raw' | 'stego'
}): Promise<SendResult> {
  const packet = await encryptMessage({
    seed: opts.seed,
    fromId: opts.fromId,
    fromName: opts.fromName,
    toId: opts.toId,
    toName: opts.toName,
    plaintext: opts.plaintext,
  })
  const stego = packStego(packet, randomCoverText())
  const mode = opts.mode ?? 'stego'
  const envelope: TransportEnvelope = {
    id: `msg-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    fromId: opts.fromId,
    toId: opts.toId,
    mode,
    body: mode === 'stego' ? stego : JSON.stringify(packet),
    packet,
    createdAt: Date.now(),
  }
  await opts.transport.send(envelope)
  const opened = await decryptPacket({
    seed: opts.seed,
    recipientId: opts.toId,
    packet,
  })
  return { packet, stego, envelope, opened }
}
