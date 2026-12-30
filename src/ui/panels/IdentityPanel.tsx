import { useState } from 'react'
import { nextCustomAgentId } from '../../modules/identity'
import type { AgentCard, AgentRecord, VaultState } from '../../modules/shared/types'
import { ENGINE_LABEL } from '../../modules/shared/types'

export function IdentityPanel(props: {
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
        <p className="lead">
          主种子只保存在本机。DID 与 0x 地址由派生公钥确定，挑战随机数在本地签名后再用公钥验证。
        </p>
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
            <button
              className="btn primary"
              data-testid="challenge-login"
              disabled={props.busy}
              onClick={props.onLogin}
            >
              发起挑战-签名登录
            </button>
            <button className="btn danger" onClick={props.onReset}>
              重置本机身份
            </button>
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
            <div className="notice">
              登录时会签发随机 nonce，本地 ECDSA 签名后立即用公钥验签，并展示完整密码学证明。
            </div>
          )}
        </div>
      </div>

      <div>
        <h3>派生匿名 Agent 马甲</h3>
        <p className="lead">
          每个马甲从同一主种子独立派生签名、加密、收款与查看密钥，并持有已签名的 Agent Card。
        </p>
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
              <div className="caps">
                {card.capabilities.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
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
          <div className="field">
            <label>名称</label>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field">
            <label>角色</label>
            <input value={role} onChange={(e) => setRole(e.target.value)} />
          </div>
          <div className="field">
            <label>能力（逗号分隔）</label>
            <input value={caps} onChange={(e) => setCaps(e.target.value)} />
          </div>
          <div className="field">
            <label>报价</label>
            <input value={pricing} onChange={(e) => setPricing(e.target.value)} />
          </div>
        </div>
        <button
          className="btn cyan"
          data-testid="create-agent"
          onClick={() => {
            const agent: AgentRecord = {
              id: nextCustomAgentId(vault.agents),
              name: name.trim() || '自定义 Agent',
              role: role.trim() || '自定义角色',
              capabilities: caps
                .split(/[,，]/)
                .map((item) => item.trim())
                .filter(Boolean),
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
