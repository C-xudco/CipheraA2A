/**
 * REAL codec: reversible zero-width steganography.
 * Cover text is cosmetic; the hidden payload is the encrypted packet.
 */
import { sha256 } from '@noble/hashes/sha2.js'
import { concatBytes, fromUtf8, utf8 } from '../shared/bytes'
import type { EncryptedPacket } from '../shared/types'
import { parsePacket } from './e2ee'

const ZW = ['\u200b', '\u200c', '\u200d', '\u2060'] as const
const ZW_SET = new Set<string>(ZW)
const MAGIC = utf8('C2A1')

const COVER_BANK = [
  '周末天气不错，要不要一起去喝杯手冲？',
  '我最近发现一家店的耶加雪菲挺干净的。',
  '你那边忙完了吗，晚上有空的话可以出来走走。',
  '咖啡还是少糖就好，甜点我帮你看着热量。',
  '要是下雨就算了，我们改去书店坐一会儿。',
  '对了，上次说的那部电影这周五好像有晚场。',
  '你先忙，回头我把定位发你，不着急。',
  '路上注意安全，到了跟我说一声。',
]

export function randomCoverText(): string {
  const picks = [...COVER_BANK]
  for (let i = picks.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[picks[i], picks[j]] = [picks[j], picks[i]]
  }
  return picks.slice(0, 5).join('')
}

function bytesToZw(bytes: Uint8Array): string {
  let out = ''
  for (const byte of bytes) {
    out += ZW[(byte >> 6) & 3]
    out += ZW[(byte >> 4) & 3]
    out += ZW[(byte >> 2) & 3]
    out += ZW[byte & 3]
  }
  return out
}

function zwToBytes(zw: string): Uint8Array {
  if (zw.length % 4 !== 0) throw new Error('隐写长度无效')
  const out = new Uint8Array(zw.length / 4)
  for (let i = 0; i < out.length; i += 1) {
    const a = ZW.indexOf(zw[i * 4] as (typeof ZW)[number])
    const b = ZW.indexOf(zw[i * 4 + 1] as (typeof ZW)[number])
    const c = ZW.indexOf(zw[i * 4 + 2] as (typeof ZW)[number])
    const d = ZW.indexOf(zw[i * 4 + 3] as (typeof ZW)[number])
    if (a < 0 || b < 0 || c < 0 || d < 0) throw new Error('隐写字符无效')
    out[i] = (a << 6) | (b << 4) | (c << 2) | d
  }
  return out
}

function framePayload(payload: Uint8Array): Uint8Array {
  const len = new Uint8Array(4)
  new DataView(len.buffer).setUint32(0, payload.length)
  const digest = sha256(payload).slice(0, 8)
  return concatBytes(MAGIC, len, payload, digest)
}

function unframePayload(framed: Uint8Array): Uint8Array {
  if (framed.length < 16) throw new Error('隐写帧过短')
  for (let i = 0; i < MAGIC.length; i += 1) {
    if (framed[i] !== MAGIC[i]) throw new Error('未找到 CipherA2A 隐写帧')
  }
  const length = new DataView(framed.buffer, framed.byteOffset + 4, 4).getUint32(0)
  const start = 8
  const end = start + length
  if (end + 8 > framed.length) throw new Error('隐写帧不完整')
  const payload = framed.slice(start, end)
  const digest = framed.slice(end, end + 8)
  const expect = sha256(payload).slice(0, 8)
  for (let i = 0; i < 8; i += 1) {
    if (digest[i] !== expect[i]) throw new Error('隐写校验失败')
  }
  return payload
}

export function visibleText(input: string): string {
  return Array.from(input)
    .filter((ch) => !ZW_SET.has(ch))
    .join('')
}

export function extractZeroWidth(input: string): string {
  return Array.from(input)
    .filter((ch) => ZW_SET.has(ch))
    .join('')
}

export function packStego(packet: EncryptedPacket, cover = randomCoverText()): string {
  const payload = utf8(JSON.stringify(packet))
  const zw = bytesToZw(framePayload(payload))
  const chars = Array.from(cover)
  let cursor = 0
  let out = ''
  for (const ch of chars) {
    out += ch
    if (cursor < zw.length) {
      const take = Math.max(1, Math.ceil((zw.length - cursor) / Math.max(1, chars.length)))
      out += zw.slice(cursor, cursor + take)
      cursor += take
    }
  }
  if (cursor < zw.length) out += zw.slice(cursor)
  return out
}

export function unpackStego(text: string): EncryptedPacket {
  const zw = extractZeroWidth(text)
  if (!zw) throw new Error('这段文本里没有可提取的零宽隐写载荷')
  const payload = unframePayload(zwToBytes(zw))
  const packet = parsePacket(fromUtf8(payload))
  if (!packet) throw new Error('隐写载荷不是有效的加密报文')
  return packet
}

export function tryExtractPacket(text: string): { packet: EncryptedPacket; mode: 'stego' | 'raw' } {
  const trimmed = text.trim()
  const raw = parsePacket(trimmed)
  if (raw) return { packet: raw, mode: 'raw' }
  return { packet: unpackStego(text), mode: 'stego' }
}

export function visualizeZeroWidth(input: string): string {
  return Array.from(input)
    .map((ch) => {
      if (ch === '\u200b') return '⟨ZWSP⟩'
      if (ch === '\u200c') return '⟨ZWNJ⟩'
      if (ch === '\u200d') return '⟨ZWJ⟩'
      if (ch === '\u2060') return '⟨WJ⟩'
      return ch
    })
    .join('')
}

export function stegoStats(text: string): { visible: number; hidden: number } {
  const chars = Array.from(text)
  const hidden = chars.filter((ch) => ZW_SET.has(ch)).length
  return { visible: chars.length - hidden, hidden }
}
