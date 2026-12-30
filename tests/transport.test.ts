import { describe, expect, it } from 'vitest'
import { generateMasterSeed } from '../src/modules/identity'
import { LocalTransport, sendEncryptedMessage } from '../src/modules/messaging'

describe('local transport', () => {
  it('delivers an encrypted envelope to subscribers and keeps history', async () => {
    const seed = generateMasterSeed()
    const transport = new LocalTransport()
    const seen: string[] = []
    const unsubscribe = transport.subscribe((envelope) => {
      seen.push(envelope.toId)
    })

    const result = await sendEncryptedMessage({
      transport,
      seed,
      fromId: 'agent-a',
      fromName: 'A',
      toId: 'agent-b',
      toName: 'B',
      plaintext: 'via local transport',
    })

    expect(result.opened.ok).toBe(true)
    expect(seen).toEqual(['agent-b'])
    expect(transport.history()).toHaveLength(1)
    expect(transport.history()[0]?.mode).toBe('stego')
    unsubscribe()
  })
})
