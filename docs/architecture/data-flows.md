# 关键数据流

| 字段     | 值             |
| -------- | -------------- |
| 文档编号 | DOC-ARCH-FLOWS |
| 版本     | 0.2.0          |
| 状态     | Current        |
| 语言     | zh-CN          |
| 更新日期 | 2026-12-30     |

## 1. 挑战-签名登录

```mermaid
sequenceDiagram
  participant UI
  participant Identity
  participant Vault
  UI->>Identity: issueChallengeLogin(seed)
  Identity->>Identity: 生成 nonce 与登录报文
  Identity->>Identity: ECDSA 本地签名
  Identity->>Identity: 公钥验签
  Identity-->>UI: LoginProof
  UI->>Vault: 保存 loggedIn 与 proof
```

步骤：

1. UI 读取本地主种子。
2. Identity 派生 master 签名密钥。
3. 生成随机 nonce，拼出登录报文。
4. 私钥签名，公钥验签。
5. 证明对象写回保险库。私钥不离开浏览器。

## 2. E2EE 消息

```mermaid
sequenceDiagram
  participant Sender
  participant Crypto
  participant Transport
  participant Recipient
  Sender->>Crypto: encryptMessage(plaintext)
  Crypto->>Crypto: ECDH + HKDF + AES-256-GCM
  Crypto->>Crypto: ECDSA 签名报文
  Sender->>Crypto: packStego(packet)
  Sender->>Transport: send(envelope)
  Transport-->>Recipient: envelope
  Recipient->>Crypto: unpack / parse
  Recipient->>Crypto: verify + decrypt
  Crypto-->>Recipient: plaintext
```

步骤：

1. 发送方用自己的 ECDH 私钥和接收方 ECDH 公钥导出 AES 密钥。
2. AES-256-GCM 加密明文，ECDSA 签名标准字段。
3. 可选地把报文打包进日常中文隐写文本。
4. Transport 投递信封。当前 local 实现只在本页内投递。
5. 接收方先验签，再确认自己是指定接收方，最后解密。
6. 0.2.0 的发送与解密都发生在同一浏览器。`encryptMessage()` 会从同一主种子加载接收方本地密钥，用于完成本页演示。这不代表远程接收方已经独立持钥。

## 3. x402 支付

```mermaid
sequenceDiagram
  participant Buyer
  participant Risk
  participant Seller
  participant Ledger
  Buyer->>Seller: RFQ
  Seller-->>Buyer: 本地模拟 HTTP 402 Quote
  Buyer->>Risk: evaluateRisk(0.05)
  Risk-->>Buyer: auto-pay allowed
  Buyer->>Buyer: 签名 PaymentIntent
  Buyer->>Ledger: settle demo balances
  Seller->>Buyer: 加密交付情报
  Buyer->>Ledger: 验收，声誉 +1
```

## 4. Escrow 支付

```mermaid
sequenceDiagram
  participant Buyer
  participant Human
  participant Risk
  participant Ledger
  participant Seller
  Buyer->>Seller: RFQ
  Seller-->>Buyer: Quote 2.00 USDC
  Buyer->>Risk: evaluateRisk(2.00)
  Risk-->>Human: 超过单笔限额，请求确认
  Human-->>Buyer: 确认
  Buyer->>Ledger: lockEscrow
  Seller->>Buyer: 加密交付脚本
  Buyer->>Ledger: releaseEscrow，声誉 +1
```

若人类拒绝，状态机进入 `rejected`，账本不放款。
