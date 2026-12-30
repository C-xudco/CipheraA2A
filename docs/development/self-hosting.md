# 私有化部署

| 字段     | 值               |
| -------- | ---------------- |
| 文档编号 | DOC-DEV-SELFHOST |
| 版本     | 0.2.0            |
| 状态     | Current          |
| 语言     | zh-CN            |
| 更新日期 | 2026-12-30       |

## 1. 部署形态

0.2.0 是纯静态前端。私有化部署只需要：

1. 构建 `dist/`
2. 用 Nginx、Caddy 或任意静态服务器托管
3. 通过 HTTPS 提供页面，以便浏览器稳定使用 WebCrypto

当前没有必须一起部署的后端。真实 Relay 与链上 Ledger 属于后续适配器。

## 2. 构建

```bash
npm ci
npm run build
```

把 `dist/` 复制到静态目录即可。

## 3. 反向代理示例

Nginx：

```nginx
server {
  listen 443 ssl;
  server_name ciphera2a.example.internal;
  root /var/www/ciphera2a;
  index index.html;

  location / {
    try_files $uri $uri/ /index.html;
  }
}
```

Caddy：

```caddy
ciphera2a.example.internal {
  root * /var/www/ciphera2a
  encode gzip
  file_server
  try_files {path} /index.html
}
```

## 4. 配置覆盖

构建前可设置：

```bash
VITE_CIPHERA2A_PROVIDER=demo npm run build
```

0.2.0 若把 Transport 或 Ledger 改成尚未实现的值，应用会在启动时失败。这是有意行为，避免静默落到错误适配器。

## 5. 安全基线

| 项目     | 要求                                                                                                                                              |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| HTTPS    | 生产环境启用                                                                                                                                      |
| 密钥     | 不在服务器保存用户主种子或 BYOK Key                                                                                                               |
| 日志     | 静态服务器不要记录请求体中的本地数据；默认前端不上传主种子、私钥或聊天明文。BYOK 直连时 Key 和提示词会发给对应厂商。页面默认还会请求 Google Fonts |
| 演示声明 | 保留页脚中的 demo ledger 说明                                                                                                                     |
| 更新     | 升级前阅读 CHANGELOG，并提醒用户本地保险库仍在各自浏览器中                                                                                        |

## 6. 后续自托管组件

| 组件         | 何时需要                 | 接入点                         |
| ------------ | ------------------------ | ------------------------------ |
| Relay        | 多浏览器、多设备投递密文 | `MessageTransport`             |
| 模型代理     | 浏览器无法直连厂商 API   | 自建可选代理，默认仍不代持 Key |
| Chain Ledger | 真实结算                 | `Ledger`                       |
