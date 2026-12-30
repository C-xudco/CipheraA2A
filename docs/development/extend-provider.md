# 扩展指南：新增 Model Provider

| 字段     | 值                   |
| -------- | -------------------- |
| 文档编号 | DOC-DEV-EXT-PROVIDER |
| 版本     | 0.2.0                |
| 状态     | Current              |
| 语言     | zh-CN                |
| 更新日期 | 2026-12-30           |

## 1. 目标

在不改动 identity、crypto、messaging、payments 的前提下，增加一个新的模型后端。

## 2. 现有接口

`ModelProvider` 定义于 `src/modules/providers/types.ts`：

| 成员          | 含义                                                  |
| ------------- | ----------------------------------------------------- |
| `id`          | 引擎标识，当前为 `demo` / `openai` / `gemini` / `xai` |
| `label`       | 展示名称                                              |
| `requiresKey` | 是否需要 BYOK                                         |
| `complete()`  | 接收 Agent、提示词和可选 Key，返回文本                |

## 3. 步骤

1. 在 `src/modules/shared/types.ts` 的 `EngineId` 与 `ENGINE_LABEL` 中加入新标识。
2. 新建 `src/modules/providers/<name>.ts`，实现 `ModelProvider`。
3. 在 `ciphera2a.config.json` 的 `providers` 中加入 `baseUrl` 与 `model`。不要写入 API Key。
4. 在 `src/modules/providers/index.ts` 的 `createDefaultRegistry()` 中注册适配器。
5. 在 `src/ui/panels/EnginePanel.tsx` 增加 Key 输入框，测试钩子保持 `byok-<id>` 风格。
6. 在 `tests/providers.test.ts` 增加注册与缺 Key 回退测试。
7. 更新 README 模块表和本指南中的引擎列表。

## 4. 约束

1. Provider 不得读取身份私钥或保险库种子。
2. Key 只能来自调用方传入的 `apiKey`，最终来源是浏览器本地。
3. 网络失败时由 `runAgentEngine()` 回退 Demo Provider，身份保持不变。
4. 若浏览器 CORS 无法直连，不要把项目默认改成代持 Key 的后端。需要代理时，应作为自托管可选组件，并单独写 ADR。

## 5. 验收

1. 新引擎出现在引擎页。
2. 未填 Key 时回退演示引擎。
3. 切换引擎后 DID、会话和声誉不变。
4. `npm test` 与 `npm run build` 通过。
