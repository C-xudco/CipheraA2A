# 功能介绍

| 字段     | 值                |
| -------- | ----------------- |
| 文档编号 | DOC-PROD-FEATURES |
| 版本     | 0.2.0             |
| 状态     | Current           |
| 语言     | zh-CN             |
| 更新日期 | 2026-12-30        |

## 1. 状态定义

| 状态    | 含义                                         |
| ------- | -------------------------------------------- |
| Real    | 当前代码真实执行该能力                       |
| Demo    | 可演示，但不连接真实外部结算或真实多用户传输 |
| Partial | 部分真实、部分演示                           |
| Planned | 文档或接口已预留，当前未实现                 |

## 2. 功能矩阵

| ID    | 功能                       | 状态    | 模块                | 说明                                                                | 文档                                                                     |
| ----- | -------------------------- | ------- | ------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| F-001 | 本地主种子身份             | Real    | identity            | 浏览器生成并保存 32 字节种子                                        | [user-guide.md](user-guide.md)                                           |
| F-002 | DID 与 `0x` 地址展示       | Partial | identity            | 派生真实；地址不是 secp256k1 链上账户                               | [risks-and-security.md](risks-and-security.md)                           |
| F-003 | 挑战-签名登录              | Real    | identity            | 本地 nonce、ECDSA 签名与验签                                        | [user-guide.md](user-guide.md)                                           |
| F-004 | 服务端登录挑战             | Planned | identity            | 当前无服务端                                                        | [future-improvements.md](future-improvements.md)                         |
| F-005 | 默认 Agent 马甲 A/B/C/D    | Real    | identity            | 同一主种子派生                                                      | [user-guide.md](user-guide.md)                                           |
| F-006 | 自定义马甲                 | Real    | identity            | 新增后写入本地保险库                                                | [user-guide.md](user-guide.md)                                           |
| F-007 | 签名 Agent Card            | Partial | identity            | 签名真实；签名覆盖字段不含 spend/view 公钥、fingerprint、reputation | [risks-and-security.md](risks-and-security.md)                           |
| F-008 | 内置演示引擎               | Demo    | providers           | 本地固定风格回复，不访问网络                                        | [user-guide.md](user-guide.md)                                           |
| F-009 | OpenAI / Gemini / xAI BYOK | Partial | providers           | 浏览器直连真实 API；失败则回退 Demo                                 | [user-guide.md](user-guide.md)                                           |
| F-010 | E2EE 加解密                | Real    | crypto              | ECDH P-256 + HKDF + AES-256-GCM + ECDSA                             | [user-guide.md](user-guide.md)                                           |
| F-011 | 双屏对照                   | Demo    | ui                  | 左屏是本页模拟的公共渠道视图                                        | [user-guide.md](user-guide.md)                                           |
| F-012 | 零宽隐写编解码             | Real    | crypto              | 可逆打包；可被检测，不是安全层                                      | [risks-and-security.md](risks-and-security.md)                           |
| F-013 | 粘贴解密与错误密钥拒绝     | Real    | crypto / ui         | 非指定接收方会失败                                                  | [user-guide.md](user-guide.md)                                           |
| F-014 | local Transport            | Demo    | messaging           | 进程内投递                                                          | [../architecture/overview.md](../architecture/overview.md)               |
| F-015 | 真实 Relay                 | Planned | messaging           | 仅有 `MessageTransport` 接口                                        | [../development/extend-transport.md](../development/extend-transport.md) |
| F-016 | 独立收款地址展示           | Partial | identity / payments | 本地派生并展示                                                      | [user-guide.md](user-guide.md)                                           |
| F-017 | 隐身地址计算与还原         | Partial | crypto              | P-256 上的 ERC-5564 风格运算                                        | [user-guide.md](user-guide.md)                                           |
| F-018 | 人类风控限额               | Partial | payments            | 本地演示限额；x402 剧本当前不处理 `needsApproval`                   | [risks-and-security.md](risks-and-security.md)                           |
| F-019 | x402 剧本                  | Demo    | payments / ui       | 模拟 402 报价和本地余额变动                                         | [user-guide.md](user-guide.md)                                           |
| F-020 | Escrow 剧本                | Demo    | payments / ui       | 默认可触发人工确认，资金仍是演示余额                                | [user-guide.md](user-guide.md)                                           |
| F-021 | 真实链上 Ledger            | Planned | payments            | 仅有 `Ledger` 接口                                                  | [../development/extend-payment.md](../development/extend-payment.md)     |
| F-022 | 多设备同步                 | Planned | vault               | 当前无备份与同步                                                    | [future-improvements.md](future-improvements.md)                         |
| F-023 | MLS / X25519               | Planned | crypto              | 当前套件是 P-256                                                    | [future-improvements.md](future-improvements.md)                         |

## 3. 默认演示路径包含什么

默认路径不需要 API Key，可完成：

1. 生成身份
2. 挑战-签名登录
3. 查看 Agent Card
4. 发送并本地解密一条 E2EE 消息
5. 查看隐写文本
6. 做错误密钥测试
7. 生成隐身地址
8. 运行 x402 与 Escrow 演示剧本

## 4. 默认演示路径不包含什么

1. 真实微信、X 或其他第三方聊天平台接入
2. 真实 HTTP 402 支付网关
3. 真实 USDC 转账
4. 跨浏览器消息投递
5. 账号注册、云端备份或遥测上报
