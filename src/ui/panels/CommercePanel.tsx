import { useState } from 'react'
import { getRuntime } from '../../app/runtime'
import { recoverStealthAddress } from '../../modules/crypto'
import { loadLiveKeys, publicIdentity } from '../../modules/identity'
import {
  applyEvent,
  buildDelivery,
  evaluateRisk,
  prepareStealthPay,
  remainingDaily,
  signPaymentIntent,
  startRun,
} from '../../modules/payments'
import { shortHex, todayStamp } from '../../modules/shared/bytes'
import type { AgentRecord, CommerceRun, VaultState } from '../../modules/shared/types'
import { applySpend } from '../../modules/vault'
import { STEPS, sleep } from '../constants'

export function CommercePanel(props: {
  vault: VaultState
  seed: Uint8Array
  onVault: (vault: VaultState) => void
}) {
  const { vault } = props
  const runtime = getRuntime()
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
    const recovered = recoverStealthAddress(
      live.secrets.spendPriv,
      live.secrets.viewPriv,
      payment.ephemeralPubHex,
    )
    setStealthInfo(
      [
        `一次性隐身地址：${payment.stealthAddress}`,
        `临时公告公钥：${shortHex(payment.ephemeralPubHex, 16, 12)}`,
        `view tag：${payment.viewTag}`,
        recovered.stealthAddress === payment.stealthAddress
          ? '接收方已用查看密钥本地还原该地址。当前没有真实资金转移，也不会进入任何平台资金池。'
          : '还原校验失败',
      ].join('\n'),
    )
  }

  async function playX402() {
    if (!buyer || !analyst) return
    const amount = runtime.config.demo.x402Amount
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
      current = applyEvent(current, { type: 'fail', note: risk.reason })
      setRun(current)
      props.onVault({ ...vault, lastCommerce: current })
      return
    }
    current = applyEvent(current, { type: 'rfq', note: `${buyer.name} 向 ${analyst.name} 发出加密 RFQ。` })
    setRun(current)
    await sleep(runtime.config.demo.stepDelayMs)
    current = applyEvent(current, {
      type: 'quote',
      note: `卖方返回 HTTP 402 Payment Required，报价 ${amount.toFixed(2)} USDC。`,
    })
    setRun(current)
    await sleep(runtime.config.demo.stepDelayMs)
    const stealth = await prepareStealthPay(props.seed, analyst.id)
    const sig = await signPaymentIntent(props.seed, buyer.id, {
      scheme: 'x402',
      amount,
      asset: 'USDC',
      payTo: stealth.stealthAddress,
      item: current.item,
    })
    current = applyEvent(current, {
      type: 'pay',
      note: `买方在限额内自动签名付款。payTo=${stealth.stealthAddress} sig=${shortHex(sig, 10, 8)}`,
      paymentAddress: stealth.stealthAddress,
      txHash: `0x${sig.slice(0, 64)}`,
    })
    setRun(current)
    await sleep(runtime.config.demo.stepDelayMs)
    const delivery = await buildDelivery({
      registry: runtime.providers,
      seed: props.seed,
      seller: analyst,
      buyer,
      prompt: '请提供隐私巨鲸异动情报',
      byok: vault.byok,
    })
    current = applyEvent(current, {
      type: 'deliver',
      note: `情报已加密回传。${delivery.note}`,
      delivery: delivery.plaintext,
    })
    setRun(current)
    await sleep(runtime.config.demo.stepDelayMs)
    const agents = runtime.ledger.settle(vault.agents, buyer.id, analyst.id, amount, true)
    current = applyEvent(current, {
      type: 'settle',
      note: '买方自动验收通过，卖方声誉 +1。演示账本已更新；没有真实链上转账。',
    })
    setRun(current)
    props.onVault({
      ...applySpend(vault, amount),
      agents,
      lastCommerce: current,
      chats: [
        ...vault.chats,
        {
          id: `chat-${Date.now()}`,
          fromId: analyst.id,
          toId: buyer.id,
          plaintext: delivery.plaintext,
          createdAt: Date.now(),
          verified: true,
        },
      ],
    })
  }

  async function finishEscrow(base: CommerceRun, working: VaultState) {
    if (!buyer || !creative) return
    let current = applyEvent(base, {
      type: 'pay',
      note: '人类已确认，合约进入托管锁单。',
      paymentAddress: base.paymentAddress,
    })
    setRun(current)
    let agents = runtime.ledger.lockEscrow(working.agents, buyer.id, current.amount)
    props.onVault({ ...working, agents, lastCommerce: current })
    await sleep(runtime.config.demo.stepDelayMs)
    const delivery = await buildDelivery({
      registry: runtime.providers,
      seed: props.seed,
      seller: creative,
      buyer,
      prompt: '请交付 3 套 Meta 广告测试脚本',
      byok: working.byok,
    })
    current = applyEvent(current, {
      type: 'deliver',
      note: '创意 Agent 已加密交付 3 套脚本。',
      delivery: delivery.plaintext,
    })
    setRun(current)
    await sleep(runtime.config.demo.stepDelayMs)
    agents = runtime.ledger.releaseEscrow(agents, creative.id, current.amount)
    current = applyEvent(current, { type: 'settle', note: '买方验收放款，卖方声誉 +1。' })
    setRun(current)
    props.onVault({
      ...applySpend({ ...working, agents }, current.amount),
      agents,
      lastCommerce: current,
    })
  }

  async function playEscrow() {
    if (!buyer || !creative) return
    const amount = runtime.config.demo.escrowAmount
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
    current = applyEvent(current, { type: 'rfq', note: `${buyer.name} 向 ${creative.name} 发出非标 RFQ。` })
    setRun(current)
    await sleep(runtime.config.demo.stepDelayMs)
    current = applyEvent(current, {
      type: 'quote',
      note: `卖方报价 ${amount.toFixed(2)} USDC，建议走 Escrow 托管。`,
    })
    setRun(current)
    await sleep(runtime.config.demo.stepDelayMs)
    if (!risk.ok) {
      current = applyEvent(current, { type: 'fail', note: risk.reason })
      setRun(current)
      props.onVault({ ...vault, lastCommerce: current })
      return
    }
    const stealth = await prepareStealthPay(props.seed, creative.id)
    current = { ...current, paymentAddress: stealth.stealthAddress, stealth: true }
    if (risk.needsApproval) {
      current = applyEvent(current, {
        type: 'need-approval',
        note: `金额超过单笔限额 ${vault.risk.perTxLimit.toFixed(2)} USDC，等待人类二次确认。`,
      })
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
        <p className="lead">
          每个 Agent
          都有独立派生收款地址。付款可再生成一次性隐身地址。当前结算只改本地演示账本，不发生真实转账，也不经过平台资金池。
        </p>
      </div>

      <div className="grid-2">
        <div className="stack">
          <div className="field">
            <label>查看某个 Agent 的收款身份</label>
            <select
              data-testid="pay-agent"
              value={selected.id}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {vault.agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                </option>
              ))}
            </select>
          </div>
          <AgentPayMeta seed={props.seed} agent={selected} />
          <button className="btn cyan" data-testid="stealth-btn" onClick={() => void makeStealth()}>
            生成一次性隐身收款地址（ERC-5564 风格）
          </button>
          {stealthInfo ? (
            <div className="hash" data-testid="stealth-result">
              {stealthInfo}
            </div>
          ) : null}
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
              onChange={(e) =>
                props.onVault({ ...vault, risk: { ...vault.risk, perTxLimit: Number(e.target.value) } })
              }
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
              onChange={(e) =>
                props.onVault({ ...vault, risk: { ...vault.risk, dailyLimit: Number(e.target.value) } })
              }
            />
          </div>
          <label className="row">
            <input
              data-testid="limit-approval"
              type="checkbox"
              checked={vault.risk.requireHumanApproval}
              onChange={(e) =>
                props.onVault({ ...vault, risk: { ...vault.risk, requireHumanApproval: e.target.checked } })
              }
            />
            超额时需要人类二次确认
          </label>
          <p className="muted small">
            今日已支出 {(vault.spendDate === todayStamp() ? vault.spentToday : 0).toFixed(2)} /{' '}
            {vault.risk.dailyLimit.toFixed(2)} USDC，剩余 {remainingDaily(vault).toFixed(2)} USDC。
          </p>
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
              <div
                key={step.id}
                className={`step ${index < stepIndex || run.status === 'done' ? 'done' : ''} ${index === stepIndex && run.status !== 'done' ? 'current' : ''}`}
              >
                <b>0{index + 1}</b>
                <span>{step.label}</span>
              </div>
            ))}
          </div>
          {run.paymentAddress ? <div className="hash">结算地址 {run.paymentAddress}</div> : null}
          {run.delivery ? (
            <div className="plain-box" data-testid="commerce-delivery">
              {run.delivery}
            </div>
          ) : null}
          <div className="log" data-testid="commerce-log">
            {run.logs.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
          {run.status === 'done' ? (
            <div className="notice ok" data-testid="commerce-done">
              交易闭环完成 · 自动验收 · 声誉已更新
            </div>
          ) : null}
          {run.status === 'failed' ? <div className="fail-box">{run.logs.at(-1)}</div> : null}
        </div>
      ) : null}

      {pendingApproval ? (
        <div className="modal-backdrop">
          <div className="modal-card stack">
            <h3>人类二次确认</h3>
            <p>该笔 2.00 USDC 超过当前单笔自动限额。确认后才会在本地演示账本中托管锁单，不会发生真实扣款。</p>
            <div className="row">
              <button
                className="btn primary"
                data-testid="approve-payment"
                onClick={() => void pendingApproval()}
              >
                确认并锁单
              </button>
              <button
                className="btn danger"
                data-testid="reject-payment"
                onClick={() => {
                  setPendingApproval(null)
                  if (run) {
                    const rejected = applyEvent(run, { type: 'reject', note: '人类拒绝了这笔超额支付。' })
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
  const identity = publicIdentity(seed, agent.id)
  return (
    <dl className="kv">
      <dt>独立收款地址</dt>
      <dd className="mono" data-testid="recv-address">
        {identity.address}
      </dd>
      <dt>DID</dt>
      <dd className="mono">{identity.did}</dd>
      <dt>演示余额</dt>
      <dd>{agent.balance.toFixed(2)} USDC</dd>
    </dl>
  )
}
