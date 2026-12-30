# 本地开发环境

| 字段     | 值            |
| -------- | ------------- |
| 文档编号 | DOC-DEV-SETUP |
| 版本     | 0.2.0         |
| 状态     | Current       |
| 语言     | zh-CN         |
| 更新日期 | 2026-12-30    |

## 1. 前置条件

| 项目     | 要求                                                  |
| -------- | ----------------------------------------------------- |
| Node.js  | 22 或更高                                             |
| 包管理器 | npm                                                   |
| 浏览器   | 支持 WebCrypto 的现代浏览器                           |
| 网络     | 默认演示路径不需要外网；安装依赖需要访问 npm registry |

## 2. 安装与启动

```bash
npm install
npm run dev
```

开发服务器默认由 Vite 提供。打开终端输出的本地地址后，点击“生成本地主密钥身份”即可进入主流程。

## 3. 常用命令

| 命令                   | 作用                             |
| ---------------------- | -------------------------------- |
| `npm run dev`          | 启动开发服务器                   |
| `npm run build`        | 类型检查并生成静态产物到 `dist/` |
| `npm run preview`      | 预览生产构建                     |
| `npm test`             | 运行 Vitest 单元测试             |
| `npm run lint`         | 运行 oxlint                      |
| `npm run format`       | 用 Prettier 格式化仓库           |
| `npm run format:check` | 检查格式是否符合 Prettier 规则   |

## 4. 配置文件

运行时配置只来自仓库根目录 `ciphera2a.config.json`，以及下列可选环境变量：

| 变量                       | 默认值        | 说明                      |
| -------------------------- | ------------- | ------------------------- |
| `VITE_CIPHERA2A_TRANSPORT` | `local`       | 当前仅 `local` 可用       |
| `VITE_CIPHERA2A_LEDGER`    | `demo-ledger` | 当前仅 `demo-ledger` 可用 |
| `VITE_CIPHERA2A_PROVIDER`  | `demo`        | 新保险库的默认引擎        |

不要把 API Key、主种子或口令写入配置文件。BYOK Key 只应保存在使用者自己的浏览器 `localStorage`。

## 5. 重置本地状态

在身份页点击重置，或清除站点的 `localStorage` 键 `ciphera2a.vault.v1`。重置会删除本机身份、聊天记录和演示余额。
