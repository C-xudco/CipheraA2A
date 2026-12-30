/**
 * Cross-module domain types.
 * Module-private types stay next to their implementation.
 */

export type EngineId = 'demo' | 'openai' | 'gemini' | 'xai'

export type TabId = 'identity' | 'engine' | 'chat' | 'commerce'

export type AgentRecord = {
  id: string
  name: string
  role: string
  capabilities: string[]
  pricing: string
  protocol: string
  engine: EngineId
  reputation: number
  balance: number
  createdAt: number
}

export type RiskControls = {
  perTxLimit: number
  dailyLimit: number
  requireHumanApproval: boolean
}

export type ChatRecord = {
  id: string
  fromId: string
  toId: string
  plaintext: string
  createdAt: number
  verified: boolean
}

export type CommerceStepId = 'rfq' | 'quote' | 'pay' | 'deliver' | 'settle'

export type CommerceRun = {
  id: string
  scenario: 'x402' | 'escrow'
  title: string
  buyerId: string
  sellerId: string
  amount: number
  item: string
  step: CommerceStepId
  status: 'running' | 'awaiting-approval' | 'done' | 'rejected' | 'failed'
  logs: string[]
  paymentAddress?: string
  stealth?: boolean
  delivery?: string
  txHash?: string
}

export type VaultState = {
  seedB64: string
  loggedIn: boolean
  loginProof: LoginProof | null
  agents: AgentRecord[]
  byok: Partial<Record<Exclude<EngineId, 'demo'>, string>>
  risk: RiskControls
  spentToday: number
  spendDate: string
  chats: ChatRecord[]
  lastCommerce: CommerceRun | null
}

export type LoginProof = {
  nonce: string
  message: string
  signatureHex: string
  publicKeyHex: string
  verified: boolean
  signedAt: string
}

export type PublicIdentity = {
  id: string
  did: string
  address: string
  signPubHex: string
  encPubHex: string
  spendPubHex: string
  viewPubHex: string
  fingerprint: string
}

export type AgentCard = PublicIdentity & {
  name: string
  role: string
  capabilities: string[]
  pricing: string
  protocol: string
  engine: EngineId
  reputation: number
  cardSignatureHex: string
}

export type EncryptedPacket = {
  v: 1
  alg: 'ECDH-P256+HKDF-SHA256+AES-256-GCM+ECDSA-P256'
  from: {
    id: string
    name: string
    did: string
    signPubHex: string
    encPubHex: string
  }
  to: {
    id: string
    name: string
    did: string
    encPubHex: string
  }
  iv: string
  ciphertext: string
  signature: string
}

export type DecryptResult =
  | {
      ok: true
      plaintext: string
      signatureValid: true
      packet: EncryptedPacket
    }
  | {
      ok: false
      reason: string
      signatureValid: boolean
      packet?: EncryptedPacket
    }

export const ENGINE_LABEL: Record<EngineId, string> = {
  demo: '内置演示引擎',
  openai: 'OpenAI',
  gemini: 'Google Gemini',
  xai: 'xAI (Grok)',
}
