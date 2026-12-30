import { useState } from 'react'
import { getRuntime } from '../../app/runtime'
import {
  decryptPacket,
  packetPreview,
  packetWireLine,
  signatureHex,
  stegoStats,
  tryExtractPacket,
  visibleText,
  visualizeZeroWidth,
} from '../../modules/crypto'
import { sendEncryptedMessage } from '../../modules/messaging'
import { shortHex } from '../../modules/shared/bytes'
import type { DecryptResult, EncryptedPacket, VaultState } from '../../modules/shared/types'

export function ChatPanel(props: {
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
      const result = await sendEncryptedMessage({
        transport: getRuntime().transport,
        seed: props.seed,
        fromId: from.id,
        fromName: from.name,
        toId: to.id,
        toName: to.name,
        plaintext: draft,
        mode: 'stego',
      })
      setPacket(result.packet)
      setStego(result.stego)
      setOpened(result.opened)
      setPaste(result.stego)
      if (result.opened.ok) {
        props.onChat([
          ...props.vault.chats,
          {
            id: `chat-${Date.now()}`,
            fromId: from.id,
            toId: to.id,
            plaintext: result.opened.plaintext,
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
        <p className="lead">
          左侧是本页模拟的公共渠道视图，用来对照密文或隐写文本；右侧是同一浏览器内按接收方密钥验签并
          AES-256-GCM 解密后的结果。当前没有接入微信、X 或远程 Relay。
        </p>
      </div>
      <div className="grid-3">
        <div className="field">
          <label>发送方</label>
          <select data-testid="chat-from" value={fromId} onChange={(e) => setFromId(e.target.value)}>
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>
                {agent.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>接收方</label>
          <select data-testid="chat-to" value={toId} onChange={(e) => setToId(e.target.value)}>
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>
                {agent.name}
              </option>
            ))}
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
        <button
          className="btn ghost"
          disabled={!stego}
          onClick={() => void navigator.clipboard.writeText(stego)}
        >
          复制隐写文本
        </button>
      </div>

      <div className="split">
        <article className="split-pane public">
          <header>
            <strong>公共渠道视角</strong>
            <div className="toggle-row">
              <button
                className={`btn ${view === 'raw' ? 'cyan' : 'ghost'}`}
                data-testid="view-raw"
                onClick={() => setView('raw')}
              >
                原始密文包
              </button>
              <button
                className={`btn ${view === 'stego' ? 'cyan' : 'ghost'}`}
                data-testid="view-stego"
                onClick={() => setView('stego')}
              >
                语义隐写伪装
              </button>
            </div>
          </header>
          <div className="pane-body">
            {!packet ? <p className="muted">发送一条消息后，这里会出现本页模拟公共渠道看到的内容。</p> : null}
            {packet && view === 'raw' ? (
              <div>
                <p className="small muted">IV + AES-GCM ciphertext + ECDSA signature</p>
                <div className="packet" data-testid="public-raw">
                  {packetWireLine(packet)}
                  {'\n\n'}
                  {packetPreview(packet)}
                </div>
              </div>
            ) : null}
            {packet && view === 'stego' ? (
              <div className="cover-chat">
                <div className="bubble" data-testid="public-stego">
                  {showZw ? visualizeZeroWidth(stego) : visibleText(stego)}
                </div>
                <p className="small muted">
                  人类与平台只能看到日常对话。隐藏字符 {stats?.hidden ?? 0} 个，可见字符 {stats?.visible ?? 0}{' '}
                  个。
                </p>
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
            {opened?.ok ? (
              <span className="badge ok" data-testid="decrypt-badge">
                签名已验证 · AES-256-GCM 无损还原
              </span>
            ) : (
              <span className="badge">等待本地解密</span>
            )}
          </header>
          <div className="pane-body">
            {opened?.ok ? (
              <div className="plain-box" data-testid="decrypt-plain">
                {opened.plaintext}
              </div>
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
        <p className="lead">
          把伪装文本或原始密文包粘贴进来。指定接收方应能无损还原；换成未授权第三方则会干净失败。
        </p>
        <textarea
          className="paste-box"
          data-testid="paste-input"
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          placeholder="粘贴隐写文本或 JSON 密文包"
        />
        <div className="grid-2">
          <div className="field">
            <label>用哪个 Agent 尝试解密</label>
            <select
              data-testid="paste-agent"
              value={pasteAgent}
              onChange={(e) => setPasteAgent(e.target.value)}
            >
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                </option>
              ))}
            </select>
          </div>
          <div className="row" style={{ alignItems: 'end' }}>
            <button
              className="btn cyan"
              data-testid="paste-decrypt"
              disabled={busy || !paste.trim()}
              onClick={() => void decodePaste()}
            >
              提取并解密
            </button>
            <button
              className="btn ghost"
              data-testid="paste-wrong-agent"
              onClick={() =>
                setPasteAgent(
                  agents.find((agent) => agent.id === 'agent-d')?.id ?? agents[agents.length - 1].id,
                )
              }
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
        {pasteResult && !pasteResult.ok ? (
          <div className="fail-box" data-testid="paste-fail">
            {pasteResult.reason}
          </div>
        ) : null}
      </div>
    </section>
  )
}
