/**
 * REAL math, DEMO settlement: ERC-5564-style stealth addresses on P-256.
 * Address encoding is EVM-style (keccak last 20 bytes), not secp256k1 Ethereum keys.
 */
import { p256 } from '@noble/curves/nist.js'
import { keccak_256 } from '@noble/hashes/sha3.js'
import { bytesToHex, bytesToNumberBE, hexToBytes, numberToBytesBE } from '@noble/curves/utils.js'
import { evmAddressFromPub, publicUncompressed } from '../identity'

const ORDER = p256.Point.Fn.ORDER

function hashToScalar(shared: Uint8Array): bigint {
  const hashed = keccak_256(shared)
  let scalar = bytesToNumberBE(hashed) % ORDER
  if (scalar === 0n) scalar = 1n
  return scalar
}

export type StealthPayment = {
  ephemeralPubHex: string
  stealthPubHex: string
  stealthAddress: string
  viewTag: string
}

export function createStealthAddress(spendPubHex: string, viewPubHex: string): StealthPayment {
  const ephemeral = p256.keygen()
  const shared = p256.getSharedSecret(ephemeral.secretKey, hexToBytes(viewPubHex), true)
  const tweak = hashToScalar(shared)
  const spendPoint = p256.Point.fromBytes(hexToBytes(spendPubHex))
  const stealthPoint = spendPoint.add(p256.Point.BASE.multiply(tweak))
  const stealthPub = stealthPoint.toBytes(false)
  return {
    ephemeralPubHex: bytesToHex(ephemeral.publicKey),
    stealthPubHex: bytesToHex(stealthPub),
    stealthAddress: evmAddressFromPub(stealthPub),
    viewTag: bytesToHex(keccak_256(shared).slice(0, 1)),
  }
}

export function recoverStealthAddress(
  spendPriv: Uint8Array,
  viewPriv: Uint8Array,
  ephemeralPubHex: string,
): { stealthAddress: string; stealthPrivHex: string } {
  const shared = p256.getSharedSecret(viewPriv, hexToBytes(ephemeralPubHex), true)
  const tweak = hashToScalar(shared)
  const spendScalar = bytesToNumberBE(spendPriv)
  const stealthScalar = (spendScalar + tweak) % ORDER
  const stealthPriv = numberToBytesBE(stealthScalar, 32)
  const stealthPub = publicUncompressed(stealthPriv)
  return {
    stealthAddress: evmAddressFromPub(stealthPub),
    stealthPrivHex: bytesToHex(stealthPriv),
  }
}
