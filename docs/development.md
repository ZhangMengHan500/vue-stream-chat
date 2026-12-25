# AI 开发记录

本项目由 Codex 按需求截图从空仓库实现。[AI 开发对话全文](conversation.md) 保留了用户原话、仓库确认、进度更新和交付答复。下文按操作顺序记录实现过程、遇到的问题和验证结果。

## 任务输入和确认

- 初始请求为完成截图中的 Vue 3 对话项目，连接 GitHub 并提交。代码要求使用 TypeScript、职责分离，界面和文字尽量简洁自然。
- 截图要求展示会话主题与开始时间，可新建和进入已有会话。消息要支持 SSE、自动滚动、停止和失败重试。使用 Bun、Vite 和多环境配置，兼容 PC 与移动 H5。可用本地模拟服务，需说明真实接口切换方式，提交公开仓库、README 及 AI 开发记录。
- Codex 检查工作目录后发现没有文件、提交或远端。通过 SSH 确认 GitHub 身份后，询问要新建仓库还是只在本地完成。
- 用户选择「新建公开仓库 ZhangMengHan500/vue-stream-chat 并推送」。后续实现、测试、文档和推送由 Codex 执行。

## 1. 准备项目

本机已有 Node.js 和 Git，安装 Bun 1.5.0。GitHub CLI 创建仓库时连接断开，随后通过 GitHub API 查询，确认仓库已经创建且可见性为 public。将本地分支改为 main，配置 SSH 远端和 GitHub 隐私邮箱。

用 Bun 安装 Vue、Vite 和 TypeScript，提交锁文件。Vite 分开发、测试和生产三套配置，模型密钥单独由 Bun 从本地环境读取。用 Playwright 安装 Chromium 测试环境，恢复安装过程中被自动清理的旧版本浏览器缓存。

## 2. 聊天服务与历史记录

[2f7559f](https://github.com/ZhangMengHan500/vue-stream-chat/commit/2f7559f) 实现本地服务、SSE 解析、会话状态与持久化。

- 服务按 Chat Completions 的文本增量格式输出。四条首页示例各有预设回复，其他问题说明模拟服务的限制。发送「模拟失败」会触发一次 503，用来检查失败后是否能重发原问题。
- 对话需要 POST 请求体，客户端用 fetch 读取响应流。第一次类型检查发现 TextDecoderStream 与当前 Bun 和 DOM 类型声明不兼容，改为 TextDecoder 增量解码。保留不完整事件，等下一个网络分片到达再解析。连接提前关闭时显示错误。
- 切换会话、停止生成或离开页面时取消请求。旧请求结束时检查控制器是否仍属于当前请求，避免重置新对话的发送状态。重试只替换最后一条回复。再次提问时过滤未完成轮次。
- 持久化保存主题、开始时间和消息。刷新后把残留的生成中状态转成已停止。遇到无效缓存时提示用户并保留原始数据。

## 3. 页面与交互

[23e7560](https://github.com/ZhangMengHan500/vue-stream-chat/commit/23e7560) 提交响应式界面。手写 SVG 纸飞机和头像，使用 Lucide 图标。桌面端常驻会话栏，窄屏使用抽屉。输入框处理中文输入法组词、换行、空白和长度限制。通过 marked 和 DOMPurify 显示代码块与列表。

本地启动 Vite 和 Bun，用 HTTP 请求检查分段输出。首次浏览器截图中，顶栏按钮紧贴标题，手机端较长的示例问题换行后位置不齐。提高顶栏标题样式的选择器优先级，调整卡片对齐和文案，在 1280×720、1440×900、360×740、390×844 下复查。

## 4. 测试与修正

[7bade8f](https://github.com/ZhangMengHan500/vue-stream-chat/commit/7bade8f) 添加历史记录、事件解析和浏览器用例。先运行 7 个 Bun 测试及 6 个 Chromium 测试，全部通过。

[e9c980c](https://github.com/ZhangMengHan500/vue-stream-chat/commit/e9c980c) 将请求处理从监听端口的入口文件拆出，增加 2 个服务端用例。测试中用临时 HTTP 服务接收多轮消息和随机生成的测试凭据，检查鉴权头、请求体与返回流，确认私有响应头未传回浏览器。初次构建时 TypeScript 将回调外的鉴权变量收窄为 null，改为字符串初始值后复测。

[057f125](https://github.com/ZhangMengHan500/vue-stream-chat/commit/057f125) 缩短 360px 屏幕上仍会单字换行的示例，限制搜索输入长度。

## 5. 交付检查

| 执行项 | 结果 |
| --- | --- |
| `bun run test` | 9 项通过，包含逐字节中文及 emoji、CRLF、异常断流、历史恢复和模拟上游 |
| `bun run test:e2e` | 6 项通过，包含停止后刷新、失败重试、切换会话、移动端抽屉、输入法事件及滚动 |
| `bun run build:staging` | 类型检查及打包通过，页面标题为「轻舟 · 测试」 |
| `bun run build` | 类型检查及生产构建通过 |
| 生产产物 | 从 Bun 静态服务打开首页，发送旅行问题并等到回答完整显示，保存[桌面](desktop.png)和[手机](mobile.png)截图 |

[26a2ee2](https://github.com/ZhangMengHan500/vue-stream-chat/commit/26a2ee2) 提交 README、界面截图和开发记录。公开推送后，通过禁用凭据助手的 HTTPS 克隆验证公开访问，在新副本中用锁文件安装依赖、构建两个环境并运行测试。

[241f1f2](https://github.com/ZhangMengHan500/vue-stream-chat/commit/241f1f2) 修复停止生成时的控制台警告。停止生成的用例通过，但控制台记录了一次 AbortError。浏览器在主动中止时已经关闭了流，清理阶段再次取消会收到该错误。调整为只忽略预期的取消异常，在浏览器用例中增加控制台断言。

没有使用真实 API Key，也没有调用付费模型。移动端验证使用 Chromium 模拟视口，未覆盖真机输入法及所有移动浏览器。仓库保留实现、测试、修正和交付文档的提交历史。
