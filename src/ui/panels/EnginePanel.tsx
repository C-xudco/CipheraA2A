import type { EngineId, VaultState } from '../../modules/shared/types'
import { ENGINE_LABEL } from '../../modules/shared/types'

export function EnginePanel(props: {
  vault: VaultState
  onEngine: (agentId: string, engine: EngineId) => void
  onByok: (provider: Exclude<EngineId, 'demo'>, value: string) => void
}) {
  const { vault } = props
  return (
    <section className="panel stack">
      <div>
        <h2>本地 BYOK 模型引擎</h2>
        <p className="lead">
          API Key 保存在浏览器 localStorage，不会发送到 CipherA2A
          项目服务器。若选择真实厂商并成功直连，浏览器会把该 Key
          和提示词发给对应厂商。切换引擎只更换燃料，不改变 DID、会话历史或声誉。
        </p>
      </div>
      <div className="notice">
        默认启用「内置演示引擎」，无需配置即可体验全部流程。可选填 OpenAI / Gemini / xAI Key
        做本地直连；若浏览器 CORS 拦截，会自动回退演示引擎。
      </div>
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
            <p className="muted small">
              声誉 {agent.reputation} · 演示余额 {agent.balance.toFixed(2)} USDC
            </p>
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
