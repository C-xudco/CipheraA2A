# 扩展指南：新增 Transport

| 字段     | 值                    |
| -------- | --------------------- |
| 文档编号 | DOC-DEV-EXT-TRANSPORT |
| 版本     | 0.2.0                 |
| 状态     | Current               |
| 语言     | zh-CN                 |
| 更新日期 | 2026-12-30            |

## 1. 目标

把当前进程内 `LocalTransport` 替换为真实 Relay，同时保持 E2EE 与隐写逻辑不变。

## 2. 现有接口

`MessageTransport` 定义于 `src/modules/messaging/types.ts`：

| 成员          | 含义               |
| ------------- | ------------------ |
| `id`          | 适配器标识         |
| `kind`        | `local` 或 `relay` |
| `send()`      | 投递已加密信封     |
| `subscribe()` | 接收信封           |
| `history()`   | 返回已投递记录     |

发送编排入口是 `sendEncryptedMessage()`。它负责加密、可选隐写、调用 `transport.send()`，以及本地打开报文。

## 3. 步骤

1. 新建 `src/modules/messaging/relay-transport.ts`，实现 `MessageTransport`。
2. Relay 只传输 `TransportEnvelope`，不要在服务端解密。
3. 在 `createTransport()` 中接入 `relay` 分支。
4. 放宽 `src/app/config.ts` 里 `assertSupportedRuntime()` 对 `relay` 的拒绝。
5. 用 `VITE_CIPHERA2A_TRANSPORT=relay` 或修改 `ciphera2a.config.json` 选择适配器。
6. 为 Relay 增加集成测试；单元测试继续覆盖 local 路径。
7. 更新威胁模型，补充 Relay 元数据风险。

## 4. 约束

1. Transport 不得持有接收方私钥。
2. 公共渠道只能看到密文或隐写文本。
3. UI 继续通过 `getRuntime().transport` 发送，不直接 new 具体适配器。
4. 登录挑战若改为服务端签发，应放在 identity 的新适配层，不要塞进 Transport。

## 5. 验收

1. 切换到新 Transport 后，指定接收方仍能解密。
2. 错误 Agent 仍然解密失败。
3. 关闭 Relay 时，应用给出明确错误，而不是静默丢消息。
