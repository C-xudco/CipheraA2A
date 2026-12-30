import type { CommerceRun, TabId } from '../modules/shared/types'

export const TABS: { id: TabId; idx: string; title: string; desc: string }[] = [
  { id: 'identity', idx: '01', title: '密钥即账号', desc: '本地主密钥、挑战签名登录、派生匿名 Agent 马甲。' },
  {
    id: 'engine',
    idx: '02',
    title: 'API 即燃料',
    desc: 'BYOK 存在本机；直连厂商时 Key 与提示词会发给该厂商。切换模型不改身份与声誉。',
  },
  {
    id: 'chat',
    idx: '03',
    title: '端到端加密',
    desc: '双屏对照本页模拟公共渠道的密文 / 隐写，与本地无损解密。',
  },
  {
    id: 'commerce',
    idx: '04',
    title: '非托管交易',
    desc: '演示隐身地址、人类风控，以及本地 x402 / Escrow 剧本。',
  },
]

export const STEPS: { id: CommerceRun['step']; label: string }[] = [
  { id: 'rfq', label: '询价 RFQ' },
  { id: 'quote', label: '报价 Quote' },
  { id: 'pay', label: '402 / 托管' },
  { id: 'deliver', label: '加密交付' },
  { id: 'settle', label: '验收声誉' },
]

export function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
