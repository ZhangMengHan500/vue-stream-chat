# 轻舟 AI

Vue 3 + TypeScript 写的流式聊天页。默认用 Bun 在本机分段返回预设回答，无需注册账号或申请密钥。要自由提问，请[接入模型](#接入模型)。

![桌面端新对话页](docs/desktop.png)

[查看手机端对话截图](docs/mobile.png) · [AI 开发记录](docs/development.md) · [AI 开发对话全文](docs/conversation.md)

## 运行

本机验证环境为 Bun 1.5.0、Node.js 22.22.2。用 Bun 安装依赖和运行服务，Vite、Playwright 使用 Node.js。

```sh
git clone https://github.com/ZhangMengHan500/vue-stream-chat.git
cd vue-stream-chat
bun install --frozen-lockfile
bun run dev
```

打开 <http://localhost:5173>。开发时 Vite 把 `/api` 转发到本机 8787 端口。两个端口都需要可用。

| 场景 | 操作 |
| --- | --- |
| 看流式回答 | 点首页的「编程助手」，回答会逐段出现。向上翻阅会暂停跟随，点向下箭头回到底部。 |
| 试中断 | 生成时点输入框右下角的方块。已收到的文字会留下，点「重试」可重新生成。 |
| 试失败 | 在模拟模式下发送 `模拟失败`。首次返回 503，点「重试」后成功，不会重复插入问题。 |
| 继续对话 | 左侧按开始时间分组，支持按标题搜索。手机上点左上角展开列表。 |
| 键盘 | Enter 发送，Shift + Enter 换行，Ctrl / ⌘ + K 搜索。 |

第一次打开会写入七条示例会话。新会话在发送第一条消息后才保存，用问题的前 32 个字符作标题。记录存在当前站点的 localStorage 中，刷新可恢复，清除站点数据后会丢失。不同设备和端口之间不会同步。

## 环境与构建

| 命令 | Vite 配置 | 用途 |
| --- | --- | --- |
| `bun run dev` | `.env.development` | 开发和热更新 |
| `bun run build:staging` | `.env.staging` | 构建测试版，浏览器标题带「测试」 |
| `bun run build` | `.env.production` | 类型检查及生产构建 |

停止开发服务后运行 `bun run build` 和 `bun run start`，访问 <http://127.0.0.1:8787>。Bun 同时提供 `dist/` 静态文件和聊天接口。只部署静态文件时，需要另行提供 `/api/chat`。

## 接入模型

支持按 Chat Completions 格式返回 SSE 的文本模型。将根目录 `.env.example` 复制为 `.env.local`，填写服务商提供的完整接口地址、模型或接入点 ID 和密钥，然后重启服务。以火山方舟为例，实际可用的接入点以账号配置为准。

```dotenv
CHAT_PROVIDER=remote
CHAT_ENDPOINT=https://ark.cn-beijing.volces.com/api/v3/chat/completions
CHAT_MODEL=
CHAT_API_KEY=
```

- `CHAT_*` 由 Bun 读取。`.env.local` 已被 Git 忽略，密钥不要使用 `VITE_` 前缀。切回本地时将 `CHAT_PROVIDER` 改为 `mock`。
- 浏览器向 `VITE_CHAT_URL`（默认 `/api/chat`）发送当前问题和最近十轮完整问答。服务端补上模型名、系统提示、`stream: true` 和鉴权头。开启远程模式后，这些对话内容会发给模型服务商。
- 客户端从 `choices[0].delta.content` 读取文本，以 `data: [DONE]` 为结束标记。上游格式不同时，调整 `server/chat.ts` 或 `src/chat/stream.ts`。
- 服务默认只监听本机。公开部署前请补充访问控制、限流并关闭反向代理的响应缓冲。

## 测试

```sh
bun run test
bun run playwright install chromium --only-shell
bun run test:e2e
```

浏览器测试使用本地模拟服务。若开发服务正在运行，请先确认它处于模拟模式。没有运行时 Playwright 会自行启动。

## 目录

```text
src/
  chat/          会话状态、历史存储、SSE 解析和示例问题
  components/    侧栏、欢迎页、消息列表、输入框
  styles/        配色、主题和基础样式
  App.vue        页面布局和快捷键
server/
  index.ts       Bun 服务入口和静态文件
  chat.ts        输入校验和模型转发
  mock.ts        本地分段回复和失败场景
tests/           Bun 单元测试、上游转发测试
e2e/             Playwright 浏览器用例
docs/            开发记录和界面截图
```

图标使用 Lucide。回复由 marked 解析 Markdown，再经 DOMPurify 白名单过滤后显示。
