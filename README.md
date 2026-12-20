# mo-mirror-chat

镜像风格聊天网页前端，附带本地 Node.js 代理服务。

## 安全说明

- 上游 API Key 只保存在本机 `.env`，仓库不提交该文件。
- `server.js` 通过环境变量读取 Key，浏览器前端不接触真实 Key。
- 首次运行前复制 `.env.example` 为 `.env`，填入你自己的配置。

## 本地运行

1. 安装依赖：`npm install`
2. 复制配置：`cp .env.example .env`，填写上游地址和 Key
3. 启动：`node server.js`
4. 浏览器打开 `http://localhost:3000/mo.html`
