# 系统架构总览

| 字段     | 值                |
| -------- | ----------------- |
| 文档编号 | DOC-ARCH-OVERVIEW |
| 版本     | 0.2.0             |
| 状态     | Current           |
| 语言     | zh-CN             |
| 更新日期 | 2026-12-30        |

## 1. 系统上下文

当前 0.2.0 是纯前端应用。浏览器同时承担身份保管、加密、演示传输和演示账本。外部系统包括可选的模型厂商 API，以及页面加载时请求的 Google Fonts。

```mermaid
flowchart LR
  Human[人类操作者] --> UI[CipherA2A UI]
  UI --> Runtime[app/runtime]
  Runtime --> BrowserStore[localStorage]
  Runtime --> ModelAPI[可选 BYOK 模型 API]
  Runtime --> DemoLedger[demo-ledger]
  Runtime --> LocalTransport[local transport]
```

## 2. 模块图

```mermaid
flowchart TB
  UI[ui] --> APP[app]
  APP --> ID[identity]
  APP --> CR[crypto]
  APP --> MSG[messaging]
  APP --> PR[providers]
  APP --> PAY[payments]
  APP --> VAULT[vault]
  MSG --> CR
  PAY --> CR
  PAY --> ID
  PAY --> PR
  CR --> ID
  VAULT --> ID
  APP --> VAULT
  ID --> SHARED[shared]
  CR --> SHARED
  MSG --> SHARED
  PR --> SHARED
  PAY --> SHARED
  VAULT --> SHARED
```

## 3. 依赖规则

| 规则  | 说明                                                                                |
| ----- | ----------------------------------------------------------------------------------- |
| R-001 | `ui` 可以调用 `app` 与各模块公开 API，但不得实现密码学细节                          |
| R-002 | `app` 是唯一组合根，负责按配置装配 Transport / Ledger / Provider，并注入 Vault 设置 |
| R-003 | `crypto` 可以依赖 `identity` 取密钥，但 `identity` 不得依赖 `crypto`                |
| R-004 | `messaging` 只负责投递，不负责解密策略以外的账本逻辑                                |
| R-005 | `providers` 不得读取身份私钥                                                        |
| R-006 | `payments` 可以编排交付，但状态机本身保持纯函数                                     |
| R-007 | `shared` 不得依赖任何业务模块                                                       |
| R-008 | 新增适配器时只改对应模块与 `app/runtime.ts`                                         |
| R-009 | 业务模块不得反向依赖 `app/`；配置由组合根注入                                       |

## 4. 目录与职责

| 路径                     | 职责                              |
| ------------------------ | --------------------------------- |
| `src/app/`               | 配置加载、运行时装配              |
| `src/modules/identity/`  | 种子、DID、登录、马甲、Agent Card |
| `src/modules/crypto/`    | E2EE、隐写、隐身地址              |
| `src/modules/messaging/` | Transport 接口与 local 实现       |
| `src/modules/providers/` | 模型 Provider 接口与适配器        |
| `src/modules/payments/`  | 风控、状态机、Ledger、结算编排    |
| `src/modules/vault/`     | 浏览器本地保险库                  |
| `src/modules/shared/`    | 字节工具与跨模块类型              |
| `src/ui/`                | React 界面                        |

## 5. 真实能力与演示能力

| 能力                        | 分类                        | 说明                                                   |
| --------------------------- | --------------------------- | ------------------------------------------------------ |
| 主种子与 HKDF 派生          | Real                        | 浏览器本地真实派生 P-256 密钥                          |
| 挑战-签名登录               | Real                        | ECDSA 签名与验签真实执行                               |
| ECDH + AES-256-GCM          | Real                        | WebCrypto 真实加解密                                   |
| 零宽隐写编解码              | Real                        | 可逆打包，不是加密本身                                 |
| ERC-5564 风格隐身地址       | Real math / Demo settlement | 曲线运算真实，资金未上链                               |
| local Transport             | Demo                        | 进程内投递，预留 Relay 接口                            |
| demo Provider               | Demo                        | 无网络的本地回复                                       |
| OpenAI / Gemini / xAI       | Real HTTP adapter           | 浏览器直连，可能被 CORS 拦截后回退                     |
| demo-ledger / x402 / Escrow | Demo                        | 状态机真实，资金变动只改本地余额                       |
| `0x` 地址                   | Demo encoding               | 由 P-256 公钥做 keccak 截断，不是 secp256k1 以太坊账户 |

## 6. 配置

唯一配置文件是仓库根目录 `ciphera2a.config.json`。可用环境变量覆盖运行时选择：

| 变量                       | 作用                                   |
| -------------------------- | -------------------------------------- |
| `VITE_CIPHERA2A_TRANSPORT` | 选择 Transport，当前仅 `local` 可用    |
| `VITE_CIPHERA2A_LEDGER`    | 选择 Ledger，当前仅 `demo-ledger` 可用 |
| `VITE_CIPHERA2A_PROVIDER`  | 新保险库的默认引擎                     |

BYOK Key 不属于配置文件，只存在用户浏览器。

## 7. 扩展点

| 扩展点   | 接口               | 未来实现               |
| -------- | ------------------ | ---------------------- |
| 消息中继 | `MessageTransport` | WebSocket / HTTP Relay |
| 模型厂商 | `ModelProvider`    | 新厂商或本地模型       |
| 结算层   | `Ledger`           | 真实链上支付           |
| 密码套件 | `crypto/` 内部实现 | MLS、X25519、secp256k1 |
