import { describe, expect, it } from 'vitest'
import { encryptMessage, packStego, tryExtractPacket, unpackStego, visibleText } from '../src/modules/crypto'
import { generateMasterSeed } from '../src/modules/identity'

describe('steganography codec', () => {
  it('packs and unpacks an encrypted packet without changing visible cover text', async () => {
    const seed = generateMasterSeed()
    const packet = await encryptMessage({
      seed,
      fromId: 'agent-a',
      fromName: 'A',
      toId: 'agent-b',
      toName: 'B',
      plaintext: 'hidden payload',
    })
    const cover = '周末天气不错，要不要一起去喝杯手冲？'
    const packed = packStego(packet, cover)
    expect(visibleText(packed)).toBe(cover)
    expect(unpackStego(packed)).toEqual(packet)
    expect(tryExtractPacket(packed).mode).toBe('stego')
  })

  it('also accepts a raw JSON packet', async () => {
    const seed = generateMasterSeed()
    const packet = await encryptMessage({
      seed,
      fromId: 'agent-a',
      fromName: 'A',
      toId: 'agent-b',
      toName: 'B',
      plaintext: 'raw',
    })
    expect(tryExtractPacket(JSON.stringify(packet)).mode).toBe('raw')
  })

  it('fails cleanly when zero-width payload is stripped', () => {
    expect(() => unpackStego('周末天气不错，要不要一起去喝杯手冲？')).toThrow(/零宽隐写/)
  })
})
