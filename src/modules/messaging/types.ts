import type { EncryptedPacket } from '../shared/types'

export type TransportKind = 'local' | 'relay'

export type TransportEnvelope = {
  id: string
  fromId: string
  toId: string
  mode: 'raw' | 'stego'
  body: string
  packet: EncryptedPacket
  createdAt: number
}

export type TransportHandler = (envelope: TransportEnvelope) => void

/** Swap point for a future relay / server transport. */
export interface MessageTransport {
  readonly id: string
  readonly kind: TransportKind
  send(envelope: TransportEnvelope): Promise<void>
  subscribe(handler: TransportHandler): () => void
  history(): TransportEnvelope[]
}
