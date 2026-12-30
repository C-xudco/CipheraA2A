# Changelog

| 字段     | 值                |
| -------- | ----------------- |
| 文档编号 | DOC-OSS-CHANGELOG |
| 版本     | 0.2.0             |
| 状态     | Current           |
| 语言     | zh-CN             |
| 更新日期 | 2026-12-30        |

本文件记录用户可见变化。格式遵循 Keep a Changelog 的分节习惯，版本号遵循语义化版本。

## [Unreleased]

### Added

1. `docs/product/` 产品介绍、功能矩阵、使用文档、风险与安全、隐私政策模板、改进方向与自由迭代说明

### Fixed

1. 更正 BYOK、公共渠道和演示结算相关表述，使之与 0.2.0 代码行为一致
2. 威胁模型补充 Google Fonts、厂商可见提示词、本地聊天明文和若干实现缺口

## [0.2.0] - 2026-12-30

### Added

1. 按 identity、crypto、messaging、providers、payments、vault、ui 拆分模块
2. `MessageTransport`、`ModelProvider`、`Ledger` 三类可替换接口
3. 单一配置文件 `ciphera2a.config.json` 与可选环境变量覆盖
4. Vitest 核心测试、oxlint、Prettier 与 CI 配置
5. `docs/` 需求、架构、开发文档，以及开源协作文件

### Changed

1. UI 改为通过组合根和模块公开 API 调用能力
2. 支付状态机改为可单测的纯函数
3. README 补充架构、路线图、自托管入口与演示免责声明

### Notes

1. 密码学步骤仍在浏览器内真实执行
2. 传输、默认模型引擎和支付结算仍是演示适配器

## [0.1.0] - 2026-12-28

### Added

1. V1 可交互原型：本地身份、挑战-签名登录、BYOK 引擎、E2EE 双屏对照、零宽隐写、隐身地址、x402 / Escrow 演示闭环
