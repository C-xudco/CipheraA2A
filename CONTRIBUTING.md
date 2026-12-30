# 贡献指南

| 字段     | 值                   |
| -------- | -------------------- |
| 文档编号 | DOC-OSS-CONTRIBUTING |
| 版本     | 0.2.0                |
| 状态     | Current              |
| 语言     | zh-CN                |
| 更新日期 | 2026-12-30           |

感谢关注 CipherA2A。本项目是可自托管的研究原型，欢迎提交缺陷修复、文档改进和适配器扩展。

## 1. 开始之前

1. 阅读 `README.md` 与 `docs/README.md`
2. 按 `docs/development/setup.md` 完成本地启动
3. 遵守 `CODE_OF_CONDUCT.md`
4. 安全问题走 `SECURITY.md`，不要公开提交利用细节

## 2. 开发流程

1. 从当前主开发分支创建功能分支
2. 保持模块边界，新增外部系统时先补接口
3. 为行为变化补充或更新测试
4. 运行：

```bash
npm run lint
npm run format:check
npm test
npm run build
```

5. 若改动 UI，按 `docs/development/testing.md` 回归主流程
6. 提交 Pull Request，并填写模板中的检查项

## 3. 提交说明

使用简短祈使句，说明改了什么以及为什么。例如：

```text
Add relay transport adapter behind MessageTransport
```

## 4. 文档

用户可见行为变化需要同步更新：

1. `CHANGELOG.md`
2. 相关 `docs/` 页面
3. 必要时新增 ADR

## 5. 评审关注点

| 关注点      | 说明                                       |
| ----------- | ------------------------------------------ |
| 边界        | 是否把密码学、传输、支付和 UI 重新缠在一起 |
| 真实 / 演示 | 是否把 demo 能力写成了生产能力             |
| 密钥        | 是否引入了仓库内密钥或默认上传 BYOK        |
| 测试        | 核心失败路径是否仍被覆盖                   |
