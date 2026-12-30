# 测试指南

| 字段     | 值              |
| -------- | --------------- |
| 文档编号 | DOC-DEV-TESTING |
| 版本     | 0.2.0           |
| 状态     | Current         |
| 语言     | zh-CN           |
| 更新日期 | 2026-12-30      |

## 1. 运行方式

```bash
npm test
npm run test:watch
```

测试在 Node 环境运行，使用 Node 自带 WebCrypto，不访问外部模型 API。

## 2. 现有用例

| 文件                      | 覆盖点                                                        |
| ------------------------- | ------------------------------------------------------------- |
| `tests/identity.test.ts`  | DID 稳定性、挑战-签名登录、篡改证明拒绝、Agent Card 验签      |
| `tests/e2ee.test.ts`      | 加密往返、错误接收方拒绝、密文篡改拒绝                        |
| `tests/stego.test.ts`     | 隐写打包/解包、可见文本不变、原始 JSON 报文、缺失载荷失败     |
| `tests/transport.test.ts` | local Transport 投递与历史记录                                |
| `tests/providers.test.ts` | Provider 注册、缺 Key 回退                                    |
| `tests/payments.test.ts`  | x402 状态机、Escrow 拒绝、风控限额、Demo Ledger、隐身地址还原 |

## 3. 编写规则

1. 核心密码学测试必须包含成功路径和失败路径。
2. 不要在单元测试里请求真实 OpenAI / Gemini / xAI。
3. 支付测试直接驱动 `applyEvent()` 与 `evaluateRisk()`，不要依赖 UI 延时。
4. 新增适配器时，至少补一条注册测试和一条失败回退测试。

## 4. 浏览器回归

发版前手工或用浏览器自动化走通：

1. 生成身份并完成挑战-签名登录
2. 查看派生 Agent Card
3. 发送 E2EE 消息，切换原始密文与隐写视图
4. 用正确 Agent 粘贴解密，再用错误 Agent 确认失败
5. 运行 x402 剧本
6. 运行 Escrow 剧本并完成人工确认

界面测试钩子使用 `data-testid`，不要依赖易变的 CSS 选择器。

## 5. CI

Origin 仓库使用根目录 `origin.ci.ts`。通用工作流见 `.github/workflows/ci.yml`。两者都执行安装、lint、格式检查、测试和构建。
