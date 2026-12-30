/**
 * DEMO transport: in-process delivery.
 * A real relay would implement the same MessageTransport interface.
 */
import type { MessageTransport, TransportEnvelope, TransportHandler } from './types'

export class LocalTransport implements MessageTransport {
  readonly id = 'local'
  readonly kind = 'local' as const
  private readonly handlers = new Set<TransportHandler>()
  private readonly inbox: TransportEnvelope[] = []

  async send(envelope: TransportEnvelope): Promise<void> {
    this.inbox.push(envelope)
    for (const handler of this.handlers) handler(envelope)
  }

  subscribe(handler: TransportHandler): () => void {
    this.handlers.add(handler)
    return () => {
      this.handlers.delete(handler)
    }
  }

  history(): TransportEnvelope[] {
    return [...this.inbox]
  }
}
