/**
 * REAL crypto: ECDH P-256 shared secret, HKDF-SHA256, AES-256-GCM, ECDSA packet signature.
 * Depends on identity only for key loading / verification helpers.
 */
import { asBuffer, b64ToBytes, bytesToB64, bytesToHex, fromUtf8, randomBytes, utf8 } from '../shared/bytes'
import type { DecryptResult, EncryptedPacket } from '../shared/types'
import { importPeerEncPub, importPeerVerifyKey, loadLiveKeys, signBytes, verifyBytes } from '../identity'

function canonicalPacketBytes(packet: Omit<EncryptedPacket, 'signature'>): Uint8Array {
  return utf8(
    JSON.stringify({
      v: packet.v,
      alg: packet.alg,
      fromDid: packet.from.did,
      toDid: packet.to.did,
      iv: packet.iv,
      ciphertext: packet.ciphertext,
    }),
  )
}

async function deriveAesKey(
  localPriv: CryptoKey,
  peerPub: CryptoKey,
  fromDid: string,
  toDid: string,
): Promise<CryptoKey> {
  const shared = await crypto.subtle.deriveBits({ name: 'ECDH', public: peerPub }, localPriv, 256)
  const hkdfKey = await crypto.subtle.importKey('raw', shared, 'HKDF', false, ['deriveKey'])
  const parties = [fromDid, toDid].sort().join('|')
  return crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: asBuffer(utf8('ciphera2a-e2ee-v1')),
      info: asBuffer(utf8(parties)),
    },
    hkdfKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function encryptMessage(opts: {
  seed: Uint8Array
  fromId: string
  fromName: string
  toId: string
  toName: string
  plaintext: string
}): Promise<EncryptedPacket> {
  const sender = await loadLiveKeys(opts.seed, opts.fromId)
  const recipient = await loadLiveKeys(opts.seed, opts.toId)
  const aesKey = await deriveAesKey(
    sender.encPrivKey,
    recipient.encPubKey,
    sender.identity.did,
    recipient.identity.did,
  )
  const iv = randomBytes(12)
  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    asBuffer(utf8(opts.plaintext)),
  )
  const unsigned: Omit<EncryptedPacket, 'signature'> = {
    v: 1,
    alg: 'ECDH-P256+HKDF-SHA256+AES-256-GCM+ECDSA-P256',
    from: {
      id: opts.fromId,
      name: opts.fromName,
      did: sender.identity.did,
      signPubHex: sender.identity.signPubHex,
      encPubHex: sender.identity.encPubHex,
    },
    to: {
      id: opts.toId,
      name: opts.toName,
      did: recipient.identity.did,
      encPubHex: recipient.identity.encPubHex,
    },
    iv: bytesToB64(iv),
    ciphertext: bytesToB64(new Uint8Array(cipherBuf)),
  }
  const signature = await signBytes(sender.signKey, canonicalPacketBytes(unsigned))
  return { ...unsigned, signature: bytesToB64(signature) }
}

export async function decryptPacket(opts: {
  seed: Uint8Array
  recipientId: string
  packet: EncryptedPacket
}): Promise<DecryptResult> {
  const packet = opts.packet
  try {
    const verifyKey = await importPeerVerifyKey(packet.from.signPubHex)
    const signatureValid = await verifyBytes(
      verifyKey,
      b64ToBytes(packet.signature),
      canonicalPacketBytes(packet),
    )
    if (!signatureValid) {
      return { ok: false, reason: 'ECDSA 签名校验失败，报文可能被篡改。', signatureValid: false, packet }
    }

    const recipient = await loadLiveKeys(opts.seed, opts.recipientId)
    if (recipient.identity.encPubHex !== packet.to.encPubHex) {
      return {
        ok: false,
        reason:
          '解密失败：当前 Agent 不是指定接收方。AES-256-GCM 需要接收方的 ECDH 私钥，未授权第三方无法还原明文。',
        signatureValid: true,
        packet,
      }
    }

    const senderPub = await importPeerEncPub(packet.from.encPubHex)
    const aesKey = await deriveAesKey(recipient.encPrivKey, senderPub, packet.from.did, packet.to.did)
    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: b64ToBytes(packet.iv) },
      aesKey,
      b64ToBytes(packet.ciphertext),
    )
    return {
      ok: true,
      plaintext: fromUtf8(new Uint8Array(plainBuf)),
      signatureValid: true,
      packet,
    }
  } catch {
    return {
      ok: false,
      reason: '解密失败：AES-256-GCM 认证标签校验未通过。当前密钥无法打开这份密文。',
      signatureValid: true,
      packet,
    }
  }
}

export function packetPreview(packet: EncryptedPacket): string {
  return JSON.stringify(packet, null, 2)
}

export function packetWireLine(packet: EncryptedPacket): string {
  return `IV:${packet.iv} | CT:${packet.ciphertext} | SIG:${packet.signature}`
}

export function signatureHex(packet: EncryptedPacket): string {
  return bytesToHex(b64ToBytes(packet.signature))
}

export function parsePacket(raw: string): EncryptedPacket | null {
  try {
    const parsed = JSON.parse(raw) as EncryptedPacket
    if (parsed?.v === 1 && parsed.iv && parsed.ciphertext && parsed.signature && parsed.from && parsed.to) {
      return parsed
    }
    return null
  } catch {
    return null
  }
}
