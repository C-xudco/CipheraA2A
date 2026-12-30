import { describe, expect, it } from 'vitest'
import { decryptPacket, encryptMessage } from '../src/modules/crypto'
import { generateMasterSeed } from '../src/modules/identity'

describe('e2ee', () => {
  it('round-trips plaintext between the intended agents', async () => {
    const seed = generateMasterSeed()
    const packet = await encryptMessage({
      seed,
      fromId: 'agent-a',
      fromName: 'A',
      toId: 'agent-b',
      toName: 'B',
      plaintext: '隐私巨鲸异动摘要',
    })
    const opened = await decryptPacket({ seed, recipientId: 'agent-b', packet })
    expect(opened.ok).toBe(true)
    if (opened.ok) expect(opened.plaintext).toBe('隐私巨鲸异动摘要')
  })

  it('rejects decryption by an unauthorized third agent', async () => {
    const seed = generateMasterSeed()
    const packet = await encryptMessage({
      seed,
      fromId: 'agent-a',
      fromName: 'A',
      toId: 'agent-b',
      toName: 'B',
      plaintext: 'only for B',
    })
    const opened = await decryptPacket({ seed, recipientId: 'agent-d', packet })
    expect(opened.ok).toBe(false)
    if (!opened.ok) {
      expect(opened.signatureValid).toBe(true)
      expect(opened.reason).toContain('不是指定接收方')
    }
  })

  it('rejects a packet whose ciphertext was tampered with', async () => {
    const seed = generateMasterSeed()
    const packet = await encryptMessage({
      seed,
      fromId: 'agent-a',
      fromName: 'A',
      toId: 'agent-b',
      toName: 'B',
      plaintext: 'intact',
    })
    const tampered = { ...packet, ciphertext: `${packet.ciphertext.slice(0, -2)}aa` }
    const opened = await decryptPacket({ seed, recipientId: 'agent-b', packet: tampered })
    expect(opened.ok).toBe(false)
  })
})
