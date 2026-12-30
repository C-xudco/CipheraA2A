# CipherA2A · 加密 Agent 交互与交易原型

| 字段   | 值                                          |
| ------ | ------------------------------------------- |
| 项目   | CipherA2A                                   |
| 版本   | 0.2.0                                       |
| 状态   | Research prototype                          |
| 许可证 | MIT                                         |
| 语言   | 简体中文，另见 [README_EN.md](README_EN.md) |

CipherA2A 是一个可自托管的研究原型，用来验证 Crypto-Native 的 Agent-to-Agent 协作路径：密钥即账号、API 即燃料、端到端加密对话，以及非托管收款与 x402 / Escrow 风格交易闭环。

0.2.0 把 V1 交互原型整理成模块化开源工程。密码学步骤在浏览器内真实执行；传输、默认模型引擎和支付结算目前是可替换的演示适配器。

## 1. 功能

1. **密钥即账号**：浏览器本地生成主种子，HKDF 派生 DID / `0x` 地址，完成挑战-签名登录，并派生多个匿名 Agent 马甲与签名 Agent Card。
2. **API 即燃料**：默认内置演示引擎；OpenAI / Gemini / xAI Key 保存在本机 `localStorage`。成功直连时，浏览器会把 Key 和提示词发给对应厂商。切换引擎不改变身份、会话或声誉。
3. **端到端加密**：ECDH P-256 + AES-256-GCM + ECDSA 签名。双屏对照公共渠道密文或零宽语义隐写，以及本地无损解密。支持粘贴解密与错误密钥失败演示。
4. **非托管交易演示**：独立收款地址、ERC-5564 风格一次性隐身地址、人类风控限额，以及 x402 / Escrow 两条剧本。

## 2. 运行截图

以下截图来自 0.2.0 本地运行实例。

### 2.1 身份与挑战-签名登录

![身份与挑战-签名登录](docs/assets/01-identity-login.png)

### 2.2 端到端加密双屏对照

![端到端加密双屏对照](docs/assets/02-e2ee-split-view.png)

### 2.3 语义隐写与错误密钥拒绝

![语义隐写与错误密钥拒绝](docs/assets/03-stego-wrong-key.png)

### 2.4 x402 与 Escrow 演示闭环

![交易演示闭环](docs/assets/04-commerce-escrow.png)

## 3. 快速开始

```bash
npm install
npm run dev
```

打开终端给出的本地地址，点击“生成本地主密钥身份”。默认路径不需要 API Key，也不连接中心化账号系统。

常用命令：

| 命令              | 作用                     |
| ----------------- | ------------------------ |
| `npm test`        | 运行核心模块测试         |
| `npm run lint`    | 静态检查                 |
| `npm run build`   | 生成可静态托管的 `dist/` |
| `npm run preview` | 预览生产构建             |

更完整的环境说明见 [docs/development/setup.md](docs/development/setup.md)。私有化部署见 [docs/development/self-hosting.md](docs/development/self-hosting.md)。

## 4. 架构概览

```mermaid
flowchart LR
  UI[ui] --> APP[app runtime]
  APP --> ID[identity]
  APP --> CR[crypto]
  APP --> MSG[messaging]
  APP --> PR[providers]
  APP --> PAY[payments]
  APP --> VAULT[vault]
```

组合根位于 `src/app/runtime.ts`。UI 不直接构造 Transport、Ledger 或 Provider。模块依赖规则见 [docs/architecture/overview.md](docs/architecture/overview.md)。

## 5. 模块表

| 模块      | 路径                    | 职责                              | 0.2.0 实现           |
| --------- | ----------------------- | --------------------------------- | -------------------- |
| identity  | `src/modules/identity`  | 种子、DID、登录、马甲、Agent Card | Real                 |
| crypto    | `src/modules/crypto`    | E2EE、隐写、隐身地址数学          | Real                 |
| messaging | `src/modules/messaging` | 加密投递与 Transport 接口         | Local demo           |
| providers | `src/modules/providers` | BYOK 模型适配器                   | Demo + 可选真实 HTTP |
| payments  | `src/modules/payments`  | 风控、状态机、Ledger、结算编排    | Demo ledger          |
| vault     | `src/modules/vault`     | 浏览器本地保险库                  | Real localStorage    |
| ui        | `src/ui`                | 四大支柱界面                      | V1 交互保留          |

## 6. 真实能力与演示能力

| 能力                                             | 分类                                     |
| ------------------------------------------------ | ---------------------------------------- |
| 主种子、HKDF 派生、ECDSA 登录、Agent Card 签名   | Real                                     |
| ECDH + AES-256-GCM、错误密钥拒绝、零宽隐写编解码 | Real                                     |
| ERC-5564 风格隐身地址计算                        | Real math                                |
| OpenAI / Gemini / xAI 浏览器直连                 | Real HTTP adapter，可能因 CORS 回退      |
| local Transport、Demo Provider、Demo Ledger      | Demo                                     |
| x402 / Escrow 资金变动                           | Demo，只改本地余额                       |
| P-256 派生的 `0x` 地址                           | Demo encoding，不是 secp256k1 以太坊账户 |

## 7. 路线图

| 版本       | 状态      | 范围                                                   |
| ---------- | --------- | ------------------------------------------------------ |
| V1 / 0.1.0 | Done      | 可交互原型                                             |
| 0.2.0      | Current   | 模块化、测试、文档、自托管说明                         |
| V2         | Candidate | 真实 Relay、可选服务端登录挑战、自建模型代理           |
| V3         | Candidate | 链上 Ledger、secp256k1 地址、MLS 或 X25519、多设备同步 |

详细需求见 [docs/requirements/prd.md](docs/requirements/prd.md)。

## 8. 文档

| 入口                                                           | 内容                           |
| -------------------------------------------------------------- | ------------------------------ |
| [docs/README.md](docs/README.md)                               | 文档索引                       |
| [docs/requirements/prd.md](docs/requirements/prd.md)           | PRD                            |
| [docs/architecture/overview.md](docs/architecture/overview.md) | 架构与依赖规则                 |
| [docs/development/setup.md](docs/development/setup.md)         | 本地开发                       |
| [docs/product/README.md](docs/product/README.md)               | 产品介绍、使用、风险、隐私模板 |
| [CONTRIBUTING.md](CONTRIBUTING.md)                             | 贡献指南                       |

## 9. 免责声明

本项目是研究原型，不是生产通信系统，也不是支付产品。页面中的余额、402 付款、托管锁单和交易哈希都来自本地演示账本，不代表真实 USDC 或链上最终性。请勿把演示地址用于真实资产。密码学实现用于教学与研究验证，尚未经过独立安全审计。

## 10. 贡献与许可证

欢迎按 [CONTRIBUTING.md](CONTRIBUTING.md) 提交改进。安全问题见 [SECURITY.md](SECURITY.md)。

本项目采用 [MIT License](LICENSE)。
