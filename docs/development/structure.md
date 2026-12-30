# 项目结构

| 字段     | 值                |
| -------- | ----------------- |
| 文档编号 | DOC-DEV-STRUCTURE |
| 版本     | 0.2.0             |
| 状态     | Current           |
| 语言     | zh-CN             |
| 更新日期 | 2026-12-30        |

## 1. 顶层目录

| 路径                    | 说明                            |
| ----------------------- | ------------------------------- |
| `ciphera2a.config.json` | 唯一运行时配置，不含密钥        |
| `src/app/`              | 配置加载与组合根                |
| `src/modules/`          | 业务模块                        |
| `src/ui/`               | React 界面                      |
| `tests/`                | 核心模块单元测试                |
| `docs/`                 | 需求、架构、开发文档与截图      |
| `origin.ci.ts`          | Origin CI                       |
| `.github/`              | Issue / PR 模板与通用 CI 工作流 |

## 2. 源码地图

```text
src/
  app/
    config.ts
    runtime.ts
  modules/
    shared/
    identity/
    crypto/
    messaging/
    providers/
    payments/
    vault/
  ui/
    App.tsx
    constants.ts
    panels/
  main.tsx
```

## 3. 模块公开入口

| 模块      | 入口                             | 公开能力                                 |
| --------- | -------------------------------- | ---------------------------------------- |
| identity  | `src/modules/identity/index.ts`  | 种子、DID、登录、马甲、Agent Card        |
| crypto    | `src/modules/crypto/index.ts`    | E2EE、隐写、隐身地址                     |
| messaging | `src/modules/messaging/index.ts` | `MessageTransport`、local 实现、发送编排 |
| providers | `src/modules/providers/index.ts` | `ModelProvider`、注册表、回退路由        |
| payments  | `src/modules/payments/index.ts`  | 风控、状态机、`Ledger`、结算编排         |
| vault     | `src/modules/vault/index.ts`     | 浏览器保险库读写                         |
| shared    | `src/modules/shared/`            | 字节工具与跨模块类型                     |

## 4. 修改边界

1. 改密码学算法：只动 `crypto/`，必要时更新 `identity/` 的密钥装载。
2. 改投递方式：新增 `messaging/` 适配器，并在 `app/runtime.ts` 注册。
3. 改模型厂商：新增 `providers/` 适配器，并扩展 `EngineId`。
4. 改结算层：新增 `payments/` 的 `Ledger` 实现。
5. 改界面：只动 `ui/`，继续调用模块公开 API。
