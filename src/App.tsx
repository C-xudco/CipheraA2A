import { useEffect, useMemo, useState } from 'react'
import { shortHex, todayStamp } from './lib/bytes'
import {
  appendLog,
  buildDelivery,
  evaluateRisk,
  lockEscrow,
  prepareStealthPay,
  releaseEscrow,
  remainingDaily,
  settleBalances,
  signPaymentIntent,
  startRun,
} from './lib/commerce'
import { decryptPacket, encryptMessage, packetPreview, packetWireLine, signatureHex } from './lib/e2ee'
import {
  issueChallengeLogin,
  loadLiveKeys,
  nextCustomAgentId,
  publicIdentity,
  seedFromB64,
  signAgentCard,
  verifyAgentCard,
} from './lib/identity'
import { recoverStealthAddress } from './lib/stealth'
import { packStego, randomCoverText, stegoStats, tryExtractPacket, visibleText, visualizeZeroWidth } from './lib/stego'
import type {
  AgentCard,
  AgentRecord,
  CommerceRun,
  DecryptResult,
  EncryptedPacket,
  EngineId,
  TabId,
  VaultState,
} from './lib/types'
import { ENGINE_LABEL } from './lib/types'
import {
  applySpend,
  clearVault,
  createFreshVault,
  loadVault,
  saveVault,
  updateAgentEngine,
} from './lib/vault'

const TABS: { id: TabId; idx: string; title: string; desc: string }[] = [
  { id: 'identity', idx: '01', title: '密钥即账号', desc: '本地主密钥、挑战签名登录、派生匿名 Agent 马甲。' },
  { id: 'engine', idx: '02', title: 'API 即燃料', desc: 'BYOK 只留在浏览器，切换模型不改身份与声誉。' },
  { id: 'chat', idx: '03', title: '端到端加密', desc: '双屏对照公共渠道密文 / 隐写，与本地无损解密。' },
  { id: 'commerce', idx: '04', title: '非托管交易', desc: '隐身收款、人类风控，以及 x402 / Escrow 闭环。' },
]

const STEPS: { id: CommerceRun['step']; label: string }[] = [
  { id: 'rfq', label: '询价 RFQ' },
  { id: 'quote', label: '报价 Quote' },
  { id: 'pay', label: '402 / 托管' },
  { id: 'deliver', label: '加密交付' },
  { id: 'settle', label: '验收声誉' },
]

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function persist(next: VaultState, setVault: (value: VaultState) => void) {
  saveVault(next)
  setVault(next)
}

export default function App() {
  const [vault, setVault] = useState<VaultState | null>(() => loadVault())
  const [tab, setTab] = useState<TabId>('identity')
  const [masterDid, setMasterDid] = useState('')
  const [masterAddress, setMasterAddress] = useState('')
  const [masterPub, setMasterPub] = useState('')
  const [cards, setCards] = useState<AgentCard[]>([])
  const [cardOk, setCardOk] = useState<Record<string, boolean>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const seed = useMemo(() => (vault ? seedFromB64(vault.seedB64) : null), [vault])

  useEffect(() => {
    if (!seed || !vault) return
    const master = publicIdentity(seed, 'master')
    setMasterDid(master.did)
    setMasterAddress(master.address)
    setMasterPub(master.signPubHex)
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
          <p>本地密钥生成身份，模型 Key 只做燃料。Agent 之间用 ECDH + AES-256-GCM 对话，资金按地址点对点结算。</p>
        </div>
        <div className="status-pills">
          <span className={`pill ${vault ? 'ok' : 'warn'}`}>{vault ? '本地身份已生成' : '尚未生成身份'}</span>
          <span className={`pill ${vault?.loggedIn ? 'ok' : 'warn'}`}>{vault?.loggedIn ? '挑战签名已通过' : '等待签名登录'}</span>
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
              onByok={(provider, value) => persist({ ...vault, byok: { ...vault.byok, [provider]: value } }, setVault)}
            />
          </div>

          <div hidden={tab !== 'chat'}>
            <ChatPanel vault={vault} seed={seed} onChat={(chats) => persist({ ...vault, chats }, setVault)} />
          </div>

          <div hidden={tab !== 'commerce'}>
            <CommercePanel
              vault={vault}
              seed={seed}
              onVault={(next) => persist(next, setVault)}
            />
          </div>
        </>
      )}

      <p className="footer-note">
        本原型的链上地址、402 付款与托管锁单均为本地演示账本，用于展示非托管结算路径。密码学步骤（密钥派生、挑战签名、ECDH、AES-256-GCM、ECDSA、零宽隐写）均在浏览器内真实执行。
      </p>
    </div>
  )
}

function IdentityPanel(props: {
  vault: VaultState
  masterDid: string
  masterAddress: string
  masterPub: string
  cards: AgentCard[]
  cardOk: Record<string, boolean>
  busy: boolean
  onLogin: () => void
  onReset: () => void
  onCreateAgent: (agent: AgentRecord) => void
}) {
  const { vault, cards } = props
  const [name, setName] = useState('Agent X · 自定义研究员')
  const [role, setRole] = useState('专题研究')
  const [caps, setCaps] = useState('资料综述, 加密回传')
  const [pricing, setPricing] = useState('0.20 USDC / 次')

  return (
    <section className="panel stack">
      <div>
        <h2>去中心化本地身份</h2>
        <p className="lead">主种子只保存在本机。DID 与 0x 地址由派生公钥确定，挑战随机数在本地签名后再用公钥验证。</p>
      </div>
      <div className="grid-2">
        <div className="stack">
          <dl className="kv">
            <dt>主 DID</dt>
            <dd className="mono">{props.masterDid}</dd>
            <dt>主地址</dt>
            <dd className="mono">{props.masterAddress}</dd>
            <dt>签名公钥</dt>
            <dd className="hash">{props.masterPub}</dd>
          </dl>
          <div className="row">
            <button className="btn primary" data-testid="challenge-login" disabled={props.busy} onClick={props.onLogin}>
              发起挑战-签名登录
            </button>
            <button className="btn danger" onClick={props.onReset}>重置本机身份</button>
          </div>
        </div>
        <div className="stack">
          {vault.loginProof ? (
            <div className={`notice ${vault.loginProof.verified ? 'ok' : 'warn'}`} data-testid="login-proof">
              <strong>{vault.loginProof.verified ? '签名已验证 · 私钥未离开浏览器' : '签名验证失败'}</strong>
              <div className="small mono">nonce: {vault.loginProof.nonce}</div>
              <div className="hash">sig: {vault.loginProof.signatureHex}</div>
            </div>
          ) : (
            <div className="notice">登录时会签发随机 nonce，本地 ECDSA 签名后立即用公钥验签，并展示完整密码学证明。</div>
          )}
        </div>
      </div>

      <div>
        <h3>派生匿名 Agent 马甲</h3>
        <p className="lead">每个马甲从同一主种子独立派生签名、加密、收款与查看密钥，并持有已签名的 Agent Card。</p>
        <div className="agent-grid">
          {cards.map((card) => (
            <article className="agent-card" key={card.id} data-testid={`agent-card-${card.id}`}>
              <header>
                <div>
                  <h3>{card.name}</h3>
                  <div className="muted small">{card.role}</div>
                </div>
                <span className={`badge ${props.cardOk[card.id] ? 'ok' : ''}`}>
                  {props.cardOk[card.id] ? 'Card 签名有效' : '校验中'}
                </span>
              </header>
              <div className="caps">{card.capabilities.map((item) => <span key={item}>{item}</span>)}</div>
              <dl className="kv">
                <dt>DID</dt>
                <dd className="mono">{card.did}</dd>
                <dt>收款地址</dt>
                <dd className="mono">{card.address}</dd>
                <dt>引擎</dt>
                <dd>{ENGINE_LABEL[card.engine]}</dd>
                <dt>报价</dt>
                <dd>{card.pricing}</dd>
                <dt>协议</dt>
                <dd>{card.protocol}</dd>
                <dt>声誉</dt>
                <dd>{vault.agents.find((agent) => agent.id === card.id)?.reputation ?? card.reputation}</dd>
              </dl>
            </article>
          ))}
        </div>
      </div>

      <div className="stack">
        <h3>创建自定义 Agent</h3>
        <div className="grid-2">
          <div className="field"><label>名称</label><input value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="field"><label>角色</label><input value={role} onChange={(e) => setRole(e.target.value)} /></div>
          <div className="field"><label>能力（逗号分隔）</label><input value={caps} onChange={(e) => setCaps(e.target.value)} /></div>
          <div className="field"><label>报价</label><input value={pricing} onChange={(e) => setPricing(e.target.value)} /></div>
        </div>
        <button
          className="btn cyan"
          data-testid="create-agent"
          onClick={() => {
            const agent: AgentRecord = {
              id: nextCustomAgentId(vault.agents),
              name: name.trim() || '自定义 Agent',
              role: role.trim() || '自定义角色',
              capabilities: caps.split(/[,，]/).map((item) => item.trim()).filter(Boolean),
              pricing: pricing.trim() || '面议',
              protocol: 'ECDH-P256 + AES-256-GCM + 零宽隐写',
              engine: 'demo',
              reputation: 1,
              balance: 1,
              createdAt: Date.now(),
            }
            props.onCreateAgent(agent)
          }}
        >
          从主种子派生新马甲
        </button>
      </div>
    </section>
  )
}

function EnginePanel(props: {
  vault: VaultState
  onEngine: (agentId: string, engine: EngineId) => void
  onByok: (provider: Exclude<EngineId, 'demo'>, value: string) => void
}) {
  const { vault } = props
  return (
    <section className="panel stack">
      <div>
        <h2>本地 BYOK 模型引擎</h2>
        <p className="lead">API Key 只写入浏览器 localStorage，不会上传到任何服务器。切换引擎只更换燃料，不改变 DID、会话历史或声誉。</p>
      </div>
      <div className="notice">默认启用「内置演示引擎」，无需配置即可体验全部流程。可选填 OpenAI / Gemini / xAI Key 做本地直连；若浏览器 CORS 拦截，会自动回退演示引擎。</div>
      <div className="grid-3">
        {(['openai', 'gemini', 'xai'] as const).map((provider) => (
          <div className="field" key={provider}>
            <label>{ENGINE_LABEL[provider]} API Key（仅本机）</label>
            <input
              type="password"
              autoComplete="off"
              data-testid={`byok-${provider}`}
              placeholder="粘贴后仅保存在 localStorage"
              value={vault.byok[provider] ?? ''}
              onChange={(e) => props.onByok(provider, e.target.value)}
            />
          </div>
        ))}
      </div>
      <div className="agent-grid">
        {vault.agents.map((agent) => (
          <article className="agent-card" key={agent.id}>
            <header>
              <h3>{agent.name}</h3>
              <span className="badge">{ENGINE_LABEL[agent.engine]}</span>
            </header>
            <p className="muted small">声誉 {agent.reputation} · 演示余额 {agent.balance.toFixed(2)} USDC</p>
            <div className="field">
              <label>选择该 Agent 的燃料</label>
              <select
                data-testid={`engine-${agent.id}`}
                value={agent.engine}
                onChange={(e) => props.onEngine(agent.id, e.target.value as EngineId)}
              >
                <option value="demo">内置演示引擎（免配置）</option>
                <option value="openai">OpenAI</option>
                <option value="gemini">Google Gemini</option>
                <option value="xai">xAI (Grok)</option>
              </select>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function ChatPanel(props: {
  vault: VaultState
  seed: Uint8Array
  onChat: (chats: VaultState['chats']) => void
}) {
  const agents = props.vault.agents
  const [fromId, setFromId] = useState(agents[0]?.id ?? 'agent-a')
  const [toId, setToId] = useState(agents[1]?.id ?? 'agent-b')
  const [draft, setDraft] = useState('请提供一份隐私巨鲸异动摘要，回传时走加密通道。')
  const [packet, setPacket] = useState<EncryptedPacket | null>(null)
  const [stego, setStego] = useState('')
  const [view, setView] = useState<'raw' | 'stego'>('raw')
  const [showZw, setShowZw] = useState(false)
  const [opened, setOpened] = useState<DecryptResult | null>(null)
  const [paste, setPaste] = useState('')
  const [pasteAgent, setPasteAgent] = useState(agents[1]?.id ?? 'agent-b')
  const [pasteResult, setPasteResult] = useState<DecryptResult | null>(null)
  const [busy, setBusy] = useState(false)

  const from = agents.find((agent) => agent.id === fromId) ?? agents[0]
  const to = agents.find((agent) => agent.id === toId) ?? agents[1]

  async function send() {
    if (!from || !to || from.id === to.id) return
    setBusy(true)
    try {
      const nextPacket = await encryptMessage({
        seed: props.seed,
        fromId: from.id,
        fromName: from.name,
        toId: to.id,
        toName: to.name,
        plaintext: draft,
      })
      const packed = packStego(nextPacket, randomCoverText())
      const decrypted = await decryptPacket({ seed: props.seed, recipientId: to.id, packet: nextPacket })
      setPacket(nextPacket)
      setStego(packed)
      setOpened(decrypted)
      setPaste(packed)
      if (decrypted.ok) {
        props.onChat([
          ...props.vault.chats,
          {
            id: `chat-${Date.now()}`,
            fromId: from.id,
            toId: to.id,
            plaintext: decrypted.plaintext,
            createdAt: Date.now(),
            verified: true,
          },
        ])
      }
    } finally {
      setBusy(false)
    }
  }

  async function decodePaste() {
    setBusy(true)
    try {
      const extracted = tryExtractPacket(paste)
      const result = await decryptPacket({
        seed: props.seed,
        recipientId: pasteAgent,
        packet: extracted.packet,
      })
      setPasteResult(result)
    } catch (err) {
      setPasteResult({
        ok: false,
        signatureValid: false,
        reason: err instanceof Error ? err.message : '无法解析粘贴内容',
      })
    } finally {
      setBusy(false)
    }
  }

  const stats = stego ? stegoStats(stego) : null

  return (
    <section className="panel stack">
      <div>
        <h2>端到端加密 A2A 对话</h2>
        <p className="lead">左侧是微信 / X / 中继网络能看到的公共渠道；右侧是对方 Agent 在本地 Skill 中验签并 AES-256-GCM 解密后的结果。</p>
      </div>
      <div className="grid-3">
        <div className="field">
          <label>发送方</label>
          <select data-testid="chat-from" value={fromId} onChange={(e) => setFromId(e.target.value)}>
            {agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label>接收方</label>
          <select data-testid="chat-to" value={toId} onChange={(e) => setToId(e.target.value)}>
            {agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label>明文指令</label>
          <input data-testid="chat-draft" value={draft} onChange={(e) => setDraft(e.target.value)} />
        </div>
      </div>
      <div className="row">
        <button className="btn primary" data-testid="send-e2ee" disabled={busy} onClick={() => void send()}>
          加密发送并生成双屏对照
        </button>
        <button className="btn ghost" disabled={!stego} onClick={() => void navigator.clipboard.writeText(stego)}>
          复制隐写文本
        </button>
      </div>

      <div className="split">
        <article className="split-pane public">
          <header>
            <strong>公共渠道视角</strong>
            <div className="toggle-row">
              <button className={`btn ${view === 'raw' ? 'cyan' : 'ghost'}`} data-testid="view-raw" onClick={() => setView('raw')}>原始密文包</button>
              <button className={`btn ${view === 'stego' ? 'cyan' : 'ghost'}`} data-testid="view-stego" onClick={() => setView('stego')}>语义隐写伪装</button>
            </div>
          </header>
          <div className="pane-body">
            {!packet ? <p className="muted">发送一条消息后，这里会出现中继网络看到的内容。</p> : null}
            {packet && view === 'raw' ? (
              <div>
                <p className="small muted">IV + AES-GCM ciphertext + ECDSA signature</p>
                <div className="packet" data-testid="public-raw">{packetWireLine(packet)}{'\n\n'}{packetPreview(packet)}</div>
              </div>
            ) : null}
            {packet && view === 'stego' ? (
              <div className="cover-chat">
                <div className="bubble" data-testid="public-stego">{showZw ? visualizeZeroWidth(stego) : visibleText(stego)}</div>
                <p className="small muted">人类与平台只能看到日常对话。隐藏字符 {stats?.hidden ?? 0} 个，可见字符 {stats?.visible ?? 0} 个。</p>
                <button className="btn ghost" onClick={() => setShowZw((value) => !value)}>
                  {showZw ? '隐藏零宽标记' : '显示零宽标记'}
                </button>
              </div>
            ) : null}
          </div>
        </article>
        <article className="split-pane local">
          <header>
            <strong>对方加密 Agent 视角</strong>
            {opened?.ok ? <span className="badge ok" data-testid="decrypt-badge">签名已验证 · AES-256-GCM 无损还原</span> : <span className="badge">等待本地解密</span>}
          </header>
          <div className="pane-body">
            {opened?.ok ? (
              <div className="plain-box" data-testid="decrypt-plain">{opened.plaintext}</div>
            ) : opened && !opened.ok ? (
              <div className="fail-box">{opened.reason}</div>
            ) : (
              <p className="muted">接收方会提取载荷、验证发送方 ECDSA 签名，再用本地 ECDH 私钥解密。</p>
            )}
            {packet ? <p className="small muted">签名指纹 {shortHex(signatureHex(packet), 12, 10)}</p> : null}
          </div>
        </article>
      </div>

      <div className="stack">
        <h3>跨平台粘贴解密测试</h3>
        <p className="lead">把伪装文本或原始密文包粘贴进来。指定接收方应能无损还原；换成未授权第三方则会干净失败。</p>
        <textarea className="paste-box" data-testid="paste-input" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="粘贴隐写文本或 JSON 密文包" />
        <div className="grid-2">
          <div className="field">
            <label>用哪个 Agent 尝试解密</label>
            <select data-testid="paste-agent" value={pasteAgent} onChange={(e) => setPasteAgent(e.target.value)}>
              {agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
            </select>
          </div>
          <div className="row" style={{ alignItems: 'end' }}>
            <button className="btn cyan" data-testid="paste-decrypt" disabled={busy || !paste.trim()} onClick={() => void decodePaste()}>
              提取并解密
            </button>
            <button
              className="btn ghost"
              data-testid="paste-wrong-agent"
              onClick={() => setPasteAgent(agents.find((agent) => agent.id === 'agent-d')?.id ?? agents[agents.length - 1].id)}
            >
              改用路人观察者
            </button>
          </div>
        </div>
        {pasteResult?.ok ? (
          <div className="notice ok" data-testid="paste-success">
            <strong>签名已验证 · AES-256-GCM 无损还原</strong>
            <div className="plain-box">{pasteResult.plaintext}</div>
          </div>
        ) : null}
        {pasteResult && !pasteResult.ok ? <div className="fail-box" data-testid="paste-fail">{pasteResult.reason}</div> : null}
      </div>
    </section>
  )
}

function CommercePanel(props: {
  vault: VaultState
  seed: Uint8Array
  onVault: (vault: VaultState) => void
}) {
  const { vault } = props
  const [selectedId, setSelectedId] = useState(vault.agents[1]?.id ?? vault.agents[0].id)
  const [stealthInfo, setStealthInfo] = useState('')
  const [run, setRun] = useState<CommerceRun | null>(vault.lastCommerce)
  const [pendingApproval, setPendingApproval] = useState<null | (() => Promise<void>)>(null)
  const selected = vault.agents.find((agent) => agent.id === selectedId) ?? vault.agents[0]
  const buyer = vault.agents.find((agent) => agent.id === 'agent-a') ?? vault.agents[0]
  const analyst = vault.agents.find((agent) => agent.id === 'agent-b') ?? vault.agents[1]
  const creative = vault.agents.find((agent) => agent.id === 'agent-c') ?? vault.agents[2] ?? vault.agents[1]

  async function makeStealth() {
    const live = await loadLiveKeys(props.seed, selected.id)
    const payment = await prepareStealthPay(props.seed, selected.id)
    const recovered = recoverStealthAddress(live.secrets.spendPriv, live.secrets.viewPriv, payment.ephemeralPubHex)
    setStealthInfo(
      [
        `一次性隐身地址：${payment.stealthAddress}`,
        `临时公告公钥：${shortHex(payment.ephemeralPubHex, 16, 12)}`,
        `view tag：${payment.viewTag}`,
        recovered.stealthAddress === payment.stealthAddress
          ? '接收方已用查看密钥本地还原该地址，资金不会进入平台资金池。'
          : '还原校验失败',
      ].join('\n'),
    )
  }

  async function playX402() {
    if (!buyer || !analyst) return
    const amount = 0.05
    const risk = evaluateRisk(amount, vault)
    let current = startRun({
      scenario: 'x402',
      title: '小额高频 · 购买隐私巨鲸异动情报',
      buyerId: buyer.id,
      sellerId: analyst.id,
      amount,
      item: '隐私巨鲸异动情报',
    })
    setRun(current)
    if (!risk.ok) {
      current = { ...appendLog(current, risk.reason), status: 'failed' }
      setRun(current)
      props.onVault({ ...vault, lastCommerce: current })
      return
    }
    current = appendLog(current, `${buyer.name} 向 ${analyst.name} 发出加密 RFQ。`, 'rfq')
    setRun(current)
    await sleep(450)
    current = appendLog(current, `卖方返回 HTTP 402 Payment Required，报价 ${amount.toFixed(2)} USDC。`, 'quote')
    setRun(current)
    await sleep(450)
    const stealth = await prepareStealthPay(props.seed, analyst.id)
    const sig = await signPaymentIntent(props.seed, buyer.id, {
      scheme: 'x402',
      amount,
      asset: 'USDC',
      payTo: stealth.stealthAddress,
      item: current.item,
    })
    current = {
      ...appendLog(current, `买方在限额内自动签名付款。payTo=${stealth.stealthAddress} sig=${shortHex(sig, 10, 8)}`, 'pay'),
      paymentAddress: stealth.stealthAddress,
      stealth: true,
      txHash: `0x${sig.slice(0, 64)}`,
    }
    setRun(current)
    await sleep(450)
    const delivery = await buildDelivery({
      seed: props.seed,
      seller: analyst,
      buyer,
      prompt: '请提供隐私巨鲸异动情报',
      byok: vault.byok,
    })
    current = { ...appendLog(current, `情报已加密回传。${delivery.note}`, 'deliver'), delivery: delivery.plaintext }
    setRun(current)
    await sleep(450)
    const agents = settleBalances(vault.agents, buyer.id, analyst.id, amount, true)
    current = { ...appendLog(current, '买方自动验收通过，卖方声誉 +1。资金点对点进入隐身地址。', 'settle'), status: 'done' }
    setRun(current)
    props.onVault({
      ...applySpend(vault, amount),
      agents,
      lastCommerce: current,
      chats: [
        ...vault.chats,
        { id: `chat-${Date.now()}`, fromId: analyst.id, toId: buyer.id, plaintext: delivery.plaintext, createdAt: Date.now(), verified: true },
      ],
    })
  }

  async function finishEscrow(base: CommerceRun, working: VaultState) {
    if (!buyer || !creative) return
    let current = appendLog(base, '人类已确认，合约进入托管锁单。', 'pay')
    setRun(current)
    let agents = lockEscrow(working.agents, buyer.id, current.amount)
    props.onVault({ ...working, agents, lastCommerce: current })
    await sleep(450)
    const delivery = await buildDelivery({
      seed: props.seed,
      seller: creative,
      buyer,
      prompt: '请交付 3 套 Meta 广告测试脚本',
      byok: working.byok,
    })
    current = { ...appendLog(current, '创意 Agent 已加密交付 3 套脚本。', 'deliver'), delivery: delivery.plaintext }
    setRun(current)
    await sleep(450)
    agents = releaseEscrow(agents, creative.id, current.amount)
    current = { ...appendLog(current, '买方验收放款，卖方声誉 +1。', 'settle'), status: 'done' }
    setRun(current)
    props.onVault({
      ...applySpend({ ...working, agents }, current.amount),
      agents,
      lastCommerce: current,
    })
  }

  async function playEscrow() {
    if (!buyer || !creative) return
    const amount = 2
    const risk = evaluateRisk(amount, vault)
    let current = startRun({
      scenario: 'escrow',
      title: '大额非标 · 3 套 Meta 广告测试脚本',
      buyerId: buyer.id,
      sellerId: creative.id,
      amount,
      item: '3 套 Meta 广告测试脚本',
    })
    setRun(current)
    current = appendLog(current, `${buyer.name} 向 ${creative.name} 发出非标 RFQ。`, 'rfq')
    setRun(current)
    await sleep(450)
    current = appendLog(current, `卖方报价 ${amount.toFixed(2)} USDC，建议走 Escrow 托管。`, 'quote')
    setRun(current)
    await sleep(450)
    if (!risk.ok) {
      current = { ...appendLog(current, risk.reason, 'pay'), status: 'failed' }
      setRun(current)
      props.onVault({ ...vault, lastCommerce: current })
      return
    }
    const stealth = await prepareStealthPay(props.seed, creative.id)
    current = { ...current, paymentAddress: stealth.stealthAddress, stealth: true }
    if (risk.needsApproval) {
      current = { ...appendLog(current, `金额超过单笔限额 ${vault.risk.perTxLimit.toFixed(2)} USDC，等待人类二次确认。`, 'pay'), status: 'awaiting-approval' }
      setRun(current)
      const snapshot = vault
      setPendingApproval(() => async () => {
        setPendingApproval(null)
        await finishEscrow(current, snapshot)
      })
      return
    }
    await finishEscrow(current, vault)
  }

  const stepIndex = run ? STEPS.findIndex((step) => step.id === run.step) : -1

  return (
    <section className="panel stack">
      <div>
        <h2>非托管隐私收款与交易闭环</h2>
        <p className="lead">每个 Agent 都有独立 HD 派生收款地址。付款可再生成一次性隐身地址，结算路径是点对点的，不经过平台资金池。</p>
      </div>

      <div className="grid-2">
        <div className="stack">
          <div className="field">
            <label>查看某个 Agent 的收款身份</label>
            <select data-testid="pay-agent" value={selected.id} onChange={(e) => setSelectedId(e.target.value)}>
              {vault.agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
            </select>
          </div>
          <AgentPayMeta seed={props.seed} agent={selected} />
          <button className="btn cyan" data-testid="stealth-btn" onClick={() => void makeStealth()}>
            生成一次性隐身收款地址（ERC-5564 风格）
          </button>
          {stealthInfo ? <div className="hash" data-testid="stealth-result">{stealthInfo}</div> : null}
        </div>
        <div className="stack">
          <h3>人类风控边界</h3>
          <div className="field">
            <label>单笔限额（USDC）</label>
            <input
              data-testid="limit-tx"
              type="number"
              min={0}
              step={0.01}
              value={vault.risk.perTxLimit}
              onChange={(e) => props.onVault({ ...vault, risk: { ...vault.risk, perTxLimit: Number(e.target.value) } })}
            />
          </div>
          <div className="field">
            <label>每日支出上限（USDC）</label>
            <input
              data-testid="limit-daily"
              type="number"
              min={0}
              step={0.01}
              value={vault.risk.dailyLimit}
              onChange={(e) => props.onVault({ ...vault, risk: { ...vault.risk, dailyLimit: Number(e.target.value) } })}
            />
          </div>
          <label className="row">
            <input
              data-testid="limit-approval"
              type="checkbox"
              checked={vault.risk.requireHumanApproval}
              onChange={(e) => props.onVault({ ...vault, risk: { ...vault.risk, requireHumanApproval: e.target.checked } })}
            />
            超额时需要人类二次确认
          </label>
          <p className="muted small">今日已支出 { (vault.spendDate === todayStamp() ? vault.spentToday : 0).toFixed(2) } / {vault.risk.dailyLimit.toFixed(2)} USDC，剩余 {remainingDaily(vault).toFixed(2)} USDC。</p>
        </div>
      </div>

      <div className="row">
        <button className="btn primary" data-testid="run-x402" onClick={() => void playX402()}>
          演示：0.05 USDC 购买巨鲸情报（x402）
        </button>
        <button className="btn cyan" data-testid="run-escrow" onClick={() => void playEscrow()}>
          演示：2.00 USDC 下单广告脚本（Escrow）
        </button>
      </div>

      {run ? (
        <div className="stack">
          <h3>{run.title}</h3>
          <div className="steps">
            {STEPS.map((step, index) => (
              <div key={step.id} className={`step ${index < stepIndex || run.status === 'done' ? 'done' : ''} ${index === stepIndex && run.status !== 'done' ? 'current' : ''}`}>
                <b>0{index + 1}</b>
                <span>{step.label}</span>
              </div>
            ))}
          </div>
          {run.paymentAddress ? <div className="hash">结算地址 {run.paymentAddress}</div> : null}
          {run.delivery ? <div className="plain-box" data-testid="commerce-delivery">{run.delivery}</div> : null}
          <div className="log" data-testid="commerce-log">{run.logs.map((line) => <div key={line}>{line}</div>)}</div>
          {run.status === 'done' ? <div className="notice ok" data-testid="commerce-done">交易闭环完成 · 自动验收 · 声誉已更新</div> : null}
          {run.status === 'failed' ? <div className="fail-box">{run.logs.at(-1)}</div> : null}
        </div>
      ) : null}

      {pendingApproval ? (
        <div className="modal-backdrop">
          <div className="modal-card stack">
            <h3>人类二次确认</h3>
            <p>该笔 2.00 USDC 超过当前单笔自动限额。确认后才会托管锁单，资金仍不会进入平台账户。</p>
            <div className="row">
              <button className="btn primary" data-testid="approve-payment" onClick={() => void pendingApproval()}>确认并锁单</button>
              <button
                className="btn danger"
                data-testid="reject-payment"
                onClick={() => {
                  setPendingApproval(null)
                  if (run) {
                    const rejected = { ...appendLog(run, '人类拒绝了这笔超额支付。'), status: 'rejected' as const }
                    setRun(rejected)
                    props.onVault({ ...vault, lastCommerce: rejected })
                  }
                }}
              >
                拒绝
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}

function AgentPayMeta({ seed, agent }: { seed: Uint8Array; agent: AgentRecord }) {
  const [address, setAddress] = useState('')
  const [did, setDid] = useState('')
  useEffect(() => {
    const identity = publicIdentity(seed, agent.id)
    setAddress(identity.address)
    setDid(identity.did)
  }, [seed, agent.id])
  return (
    <dl className="kv">
      <dt>独立收款地址</dt>
      <dd className="mono" data-testid="recv-address">{address}</dd>
      <dt>DID</dt>
      <dd className="mono">{did}</dd>
      <dt>演示余额</dt>
      <dd>{agent.balance.toFixed(2)} USDC</dd>
    </dl>
  )
}
