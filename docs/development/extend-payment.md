# 扩展指南：新增 Payment Adapter

| 字段     | 值                  |
| -------- | ------------------- |
| 文档编号 | DOC-DEV-EXT-PAYMENT |
| 版本     | 0.2.0               |
| 状态     | Current             |
| 语言     | zh-CN               |
| 更新日期 | 2026-12-30          |

## 1. 目标

在保留风控、状态机和隐身地址流程的前提下，把 `DemoLedger` 替换为真实链上结算适配器。

## 2. 现有接口

`Ledger` 定义于 `src/modules/payments/types.ts`：

| 成员              | 含义                     |
| ----------------- | ------------------------ |
| `kind`            | `demo-ledger` 或 `chain` |
| `settle()`        | x402 风格即时结算        |
| `lockEscrow()`    | 锁定买家资金             |
| `releaseEscrow()` | 验收后放款给卖家         |

纯状态机位于 `src/modules/payments/state-machine.ts`。风控位于 `risk.ts`。隐身地址数学位于 `crypto/stealth.ts`。

## 3. 步骤

1. 新建 `src/modules/payments/chain-ledger.ts`，实现 `Ledger`。
2. 若目标链使用 secp256k1，新增地址适配器，不要假装当前 P-256 `0x` 地址可直接收款。
3. 在 `createLedger()` 中接入 `chain` 分支。
4. 放宽 `assertSupportedRuntime()` 对 `chain` 的拒绝。
5. 用 `VITE_CIPHERA2A_LEDGER=chain` 或配置文件选择适配器。
6. 保持 `evaluateRisk()` 与人工确认流程。真实资金路径必须继续受单笔限额、日限额约束。
7. 为状态机、拒绝路径和适配器失败路径补测试。
8. 更新 README 免责声明、威胁模型和 CHANGELOG。

## 4. 约束

1. 支付意图签名可以继续使用现有 ECDSA 流程，但广播交易必须由新适配器完成。
2. 演示余额字段不能与真实链上余额混用而不加标识。
3. 失败时状态机进入 `failed`，不得把未确认交易标成 `done`。
4. 不要在前端代码中写入助记词、私钥或 RPC 密钥。RPC URL 可以进配置，签名材料仍留在用户控制的钱包或本地密钥中。

## 5. 验收

1. x402 与 Escrow 剧本在新适配器上能走完或给出明确失败。
2. 超额订单仍会触发人类确认。
3. 文档明确写出该适配器是否广播真实交易。
