/** REAL crypto: challenge-signature login. The verifier only needs the public key. */
import { bytesToHex, hexToBytes, randomBytes, utf8 } from '../shared/bytes'
import type { LoginProof } from '../shared/types'
import { importPeerVerifyKey, loadLiveKeys, signBytes, verifyBytes } from './keys'

export function buildLoginMessage(opts: { nonce: string; signedAt: string; did: string }): string {
  return `CipherA2A 挑战-签名登录\nnonce:${opts.nonce}\ntime:${opts.signedAt}\ndid:${opts.did}`
}

export async function issueChallengeLogin(seed: Uint8Array): Promise<LoginProof> {
  const master = await loadLiveKeys(seed, 'master')
  const nonce = bytesToHex(randomBytes(16))
  const signedAt = new Date().toISOString()
  const message = buildLoginMessage({ nonce, signedAt, did: master.identity.did })
  const signature = await signBytes(master.signKey, utf8(message))
  const verified = await verifyBytes(master.verifyKey, signature, utf8(message))
  return {
    nonce,
    message,
    signatureHex: bytesToHex(signature),
    publicKeyHex: master.identity.signPubHex,
    verified,
    signedAt,
  }
}

export async function verifyLoginProof(proof: LoginProof): Promise<boolean> {
  const verifyKey = await importPeerVerifyKey(proof.publicKeyHex)
  return verifyBytes(verifyKey, hexToBytes(proof.signatureHex), utf8(proof.message))
}
