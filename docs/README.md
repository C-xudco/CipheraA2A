# CipherA2A 文档索引

| 字段     | 值         |
| -------- | ---------- |
| 文档编号 | DOC-INDEX  |
| 版本     | 0.2.0      |
| 状态     | Current    |
| 语言     | zh-CN      |
| 更新日期 | 2026-12-30 |

## 1. 阅读顺序

1. 先读仓库根目录 `README.md`，了解项目定位与快速启动。
2. 使用者先读 `docs/product/introduction.md` 与 `docs/product/user-guide.md`。
3. 再读 `docs/requirements/prd.md`，确认范围、非目标与验收标准。
4. 然后读 `docs/architecture/overview.md`，理解模块边界与依赖规则。
5. 开发前阅读 `docs/development/setup.md` 与 `docs/development/conventions.md`。

## 2. 文档地图

| 目录                 | 内容                                                         |
| -------------------- | ------------------------------------------------------------ |
| `docs/product/`      | 产品介绍、功能矩阵、使用文档、风险、隐私模板、改进与迭代说明 |
| `docs/requirements/` | PRD、功能需求编号、非功能需求、路线图                        |
| `docs/architecture/` | 系统上下文、模块图、数据流、威胁模型、ADR                    |
| `docs/development/`  | 本地启动、扩展指南、测试、发布、私有化部署                   |
| `docs/assets/`       | README 与文档使用的运行截图                                  |

## 3. 真实能力与演示能力

密码学步骤是真实执行的。传输、模型默认引擎、支付结算目前是可替换的演示适配器。详见 `docs/architecture/overview.md` 第 5 节。
