/**
 * REAL crypto: master seed, HKDF persona derivation, WebCrypto import, ECDSA sign/verify.
 * Private keys never leave the browser process.
 */
import { p256 } from '@noble/curves/nist.js'
import { hkdf } from '@noble/hashes/hkdf.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { keccak_256 } from '@noble/hashes/sha3.js'
import {
  asBuffer,
  b64ToBytes,
  bytesToB64,
  bytesToB64Url,
  bytesToHex,
  hexToBytes,
  randomBytes,
} from '../shared/bytes'
import type { PublicIdentity } from '../shared/types'

const te = new TextEncoder()

export type DerivedSecrets = {
  signPriv: Uint8Array
  encPriv: Uint8Array
  spendPriv: Uint8Array
  viewPriv: Uint8Array
}

export type LiveKeys = {
  secrets: DerivedSecrets
  identity: PublicIdentity
  signKey: CryptoKey
  verifyKey: CryptoKey
  encPrivKey: CryptoKey
  encPubKey: CryptoKey
}

const liveCache = new Map<string, Promise<LiveKeys>>()

export function generateMasterSeed(): Uint8Array {
  return randomBytes(32)
}

export function seedToB64(seed: Uint8Array): string {
  return bytesToB64(seed)
}

export function seedFromB64(seedB64: string): Uint8Array {
  return b64ToBytes(seedB64)
}

function deriveSecret(seed: Uint8Array, info: string): Uint8Array {
  for (let counter = 0; counter < 32; counter += 1) {
    const candidate = hkdf(sha256, seed, undefined, te.encode(`${info}:${counter}`), 32)
    if (p256.utils.isValidSecretKey(candidate)) return candidate
  }
  throw new Error('无法从主种子派生有效的 P-256 私钥')
}

export function deriveSecrets(seed: Uint8Array, personaId: string): DerivedSecrets {
  return {
    signPriv: deriveSecret(seed, `ciphera2a/${personaId}/sign`),
    encPriv: deriveSecret(seed, `ciphera2a/${personaId}/enc`),
    spendPriv: deriveSecret(seed, `ciphera2a/${personaId}/spend`),
    viewPriv: deriveSecret(seed, `ciphera2a/${personaId}/view`),
  }
}

export function publicUncompressed(secret: Uint8Array): Uint8Array {
  return p256.getPublicKey(secret, false)
}

export function evmAddressFromPub(uncompressedPub: Uint8Array): string {
  const body = uncompressedPub.length === 65 ? uncompressedPub.slice(1) : uncompressedPub
  const hash = keccak_256(body)
  return `0x${bytesToHex(hash.slice(-20))}`
}

export function didFromAddress(address: string): string {
  return `did:ciphera2a:${address.slice(2)}`
}

export function fingerprintOf(pubHex: string): string {
  return bytesToHex(sha256(hexToBytes(pubHex))).slice(0, 16)
}

export function publicIdentity(seed: Uint8Array, personaId: string): PublicIdentity {
  const secrets = deriveSecrets(seed, personaId)
  const signPub = publicUncompressed(secrets.signPriv)
  const encPub = publicUncompressed(secrets.encPriv)
  const spendPub = publicUncompressed(secrets.spendPriv)
  const viewPub = publicUncompressed(secrets.viewPriv)
  const address = evmAddressFromPub(spendPub)
  const signPubHex = bytesToHex(signPub)
  return {
    id: personaId,
    did: didFromAddress(address),
    address,
    signPubHex,
    encPubHex: bytesToHex(encPub),
    spendPubHex: bytesToHex(spendPub),
    viewPubHex: bytesToHex(viewPub),
    fingerprint: fingerprintOf(signPubHex),
  }
}

async function importEcdsaPrivate(secret: Uint8Array): Promise<CryptoKey> {
  const pub = publicUncompressed(secret)
  return crypto.subtle.importKey(
    'jwk',
    {
      kty: 'EC',
      crv: 'P-256',
      d: bytesToB64Url(secret),
      x: bytesToB64Url(pub.slice(1, 33)),
      y: bytesToB64Url(pub.slice(33, 65)),
      ext: true,
    },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  )
}

async function importEcdsaPublic(pubHex: string): Promise<CryptoKey> {
  const pub = hexToBytes(pubHex)
  return crypto.subtle.importKey(
    'jwk',
    {
      kty: 'EC',
      crv: 'P-256',
      x: bytesToB64Url(pub.slice(1, 33)),
      y: bytesToB64Url(pub.slice(33, 65)),
      ext: true,
    },
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['verify'],
  )
}

async function importEcdhPrivate(secret: Uint8Array): Promise<CryptoKey> {
  const pub = publicUncompressed(secret)
  return crypto.subtle.importKey(
    'jwk',
    {
      kty: 'EC',
      crv: 'P-256',
      d: bytesToB64Url(secret),
      x: bytesToB64Url(pub.slice(1, 33)),
      y: bytesToB64Url(pub.slice(33, 65)),
      ext: true,
    },
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    ['deriveBits'],
  )
}

async function importEcdhPublic(pubHex: string): Promise<CryptoKey> {
  const pub = hexToBytes(pubHex)
  return crypto.subtle.importKey(
    'jwk',
    {
      kty: 'EC',
      crv: 'P-256',
      x: bytesToB64Url(pub.slice(1, 33)),
      y: bytesToB64Url(pub.slice(33, 65)),
      ext: true,
    },
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    [],
  )
}

export async function loadLiveKeys(seed: Uint8Array, personaId: string): Promise<LiveKeys> {
  const cacheKey = `${bytesToHex(sha256(seed))}:${personaId}`
  const cached = liveCache.get(cacheKey)
  if (cached) return cached
  const pending = (async () => {
    const secrets = deriveSecrets(seed, personaId)
    const identity = publicIdentity(seed, personaId)
    const [signKey, verifyKey, encPrivKey, encPubKey] = await Promise.all([
      importEcdsaPrivate(secrets.signPriv),
      importEcdsaPublic(identity.signPubHex),
      importEcdhPrivate(secrets.encPriv),
      importEcdhPublic(identity.encPubHex),
    ])
    return { secrets, identity, signKey, verifyKey, encPrivKey, encPubKey }
  })()
  liveCache.set(cacheKey, pending)
  return pending
}

export async function importPeerEncPub(encPubHex: string): Promise<CryptoKey> {
  return importEcdhPublic(encPubHex)
}

export async function importPeerVerifyKey(signPubHex: string): Promise<CryptoKey> {
  return importEcdsaPublic(signPubHex)
}

export async function signBytes(signKey: CryptoKey, data: Uint8Array): Promise<Uint8Array> {
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, signKey, asBuffer(data))
  return new Uint8Array(sig)
}

export async function verifyBytes(
  verifyKey: CryptoKey,
  signature: Uint8Array,
  data: Uint8Array,
): Promise<boolean> {
  return crypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' },
    verifyKey,
    asBuffer(signature),
    asBuffer(data),
  )
}

export function clearKeyCache(): void {
  liveCache.clear()
}
