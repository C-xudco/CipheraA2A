import { useEffect, useMemo, useState } from 'react'
import {
  issueChallengeLogin,
  publicIdentity,
  seedFromB64,
  signAgentCard,
  verifyAgentCard,
} from '../modules/identity'
import type { AgentCard, TabId, VaultState } from '../modules/shared/types'
import { clearVault, createFreshVault, loadVault, saveVault, updateAgentEngine } from '../modules/vault'
import { TABS } from './constants'
import { ChatPanel } from './panels/ChatPanel'
import { CommercePanel } from './panels/CommercePanel'
import { EnginePanel } from './panels/EnginePanel'
import { IdentityPanel } from './panels/IdentityPanel'

function persist(next: VaultState, setVault: (value: VaultState) => void) {
  saveVault(next)
  setVault(next)
}

export default function App() {
  const [vault, setVault] = useState<VaultState | null>(() => loadVault())
  const [tab, setTab] = useState<TabId>('identity')
  const [cards, setCards] = useState<AgentCard[]>([])
  const [cardOk, setCardOk] = useState<Record<string, boolean>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const seed = useMemo(() => (vault ? seedFromB64(vault.seedB64) : null), [vault])
  const master = useMemo(() => (seed ? publicIdentity(seed, 'master') : null), [seed])
  const masterDid = master?.did ?? ''
  const masterAddress = master?.address ?? ''
  const masterPub = master?.signPubHex ?? ''

  useEffect(() => {
    if (!seed || !vault) return
    void Promise.all(vault.agents.map((agent) => signAgentCard(seed, agent))).then(async (signed) => {
      setCards(signed)
      const checks: Record<string, boolean> = {}
      for (const card of signed) checks[card.id] = await verifyAgentCard(card)
      setCardOk(checks)
    })
  }, [seed, vault])

  async function onGenerate() {
    setError('')
    const next = createFreshVault()
    setVault(next)
    setTab('identity')
  }

  async function onLogin() {
    if (!vault || !seed) return
    setBusy(true)
    setError('')
    try {
      const proof = await issueChallengeLogin(seed)
      persist({ ...vault, loggedIn: proof.verified, loginProof: proof }, setVault)
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败')
    } finally {
      setBusy(false)
    }
  }

  function onReset() {
    clearVault()
    setVault(null)
    setCards([])
    setTab('identity')
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <p className="brand-kicker">CipherA2A Protocol Prototype</p>
          <h1>CipherA2A · 加密 Agent 交互与交易原型</h1>
          <p>
            本地密钥生成身份，模型 Key 只做燃料。Agent 之间用 ECDH + AES-256-GCM 对话，资金按地址点对点结算。
          </p>
        </div>
        <div className="status-pills">
          <span className={`pill ${vault ? 'ok' : 'warn'}`}>{vault ? '本地身份已生成' : '尚未生成身份'}</span>
          <span className={`pill ${vault?.loggedIn ? 'ok' : 'warn'}`}>
            {vault?.loggedIn ? '挑战签名已通过' : '等待签名登录'}
          </span>
          <span className="pill ok">私钥不出浏览器</span>
        </div>
      </header>

      {!vault || !seed ? (
        <section className="hero-card">
          <h2>先在本机生成一把主密钥</h2>
          <p>
            浏览器会调用 WebCrypto 与本地种子，派生 ECDSA P-256 签名身份和 ECDH P-256 加密身份。
            随后可一键派生多个匿名 Agent 马甲。整个过程不连接中心化账号系统。
          </p>
          <div className="pillar-grid">
            {TABS.map((item) => (
              <div className="pillar" key={item.id}>
                <div className="idx">{item.idx}</div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            ))}
          </div>
          <button className="btn primary" data-testid="generate-identity" onClick={() => void onGenerate()}>
            生成本地主密钥身份
          </button>
        </section>
      ) : (
        <>
          <nav className="pillar-grid" aria-label="四大能力">
            {TABS.map((item) => (
              <button
                key={item.id}
                className={`pillar ${tab === item.id ? 'active' : ''}`}
                data-testid={`tab-${item.id}`}
                onClick={() => setTab(item.id)}
              >
                <div className="idx">{item.idx}</div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </button>
            ))}
          </nav>

          {error ? <div className="notice warn">{error}</div> : null}

          <div hidden={tab !== 'identity'}>
            <IdentityPanel
              vault={vault}
              masterDid={masterDid}
              masterAddress={masterAddress}
              masterPub={masterPub}
              cards={cards}
              cardOk={cardOk}
              busy={busy}
              onLogin={() => void onLogin()}
              onReset={onReset}
              onCreateAgent={(agent) => persist({ ...vault, agents: [...vault.agents, agent] }, setVault)}
            />
          </div>

          <div hidden={tab !== 'engine'}>
            <EnginePanel
              vault={vault}
              onEngine={(agentId, engine) =>
                persist({ ...vault, agents: updateAgentEngine(vault.agents, agentId, engine) }, setVault)
              }
              onByok={(provider, value) =>
                persist({ ...vault, byok: { ...vault.byok, [provider]: value } }, setVault)
              }
            />
          </div>

          <div hidden={tab !== 'chat'}>
            <ChatPanel vault={vault} seed={seed} onChat={(chats) => persist({ ...vault, chats }, setVault)} />
          </div>

          <div hidden={tab !== 'commerce'}>
            <CommercePanel vault={vault} seed={seed} onVault={(next) => persist(next, setVault)} />
          </div>
        </>
      )}

      <p className="footer-note">
        本原型的链上地址、402
        付款与托管锁单均为本地演示账本，用于展示非托管结算路径。密码学步骤（密钥派生、挑战签名、ECDH、AES-256-GCM、ECDSA、零宽隐写）均在浏览器内真实执行。
      </p>
    </div>
  )
}
