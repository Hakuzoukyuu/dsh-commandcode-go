# dsh-commandcode-go

[![npm version](https://img.shields.io/npm/v/dsh-commandcode-go.svg)](https://www.npmjs.com/package/dsh-commandcode-go)
[![license](https://img.shields.io/npm/l/dsh-commandcode-go.svg)](LICENSE)

面向 DeepSeek Harness（DSH）的非官方 Command Code 插件，包含模型适配器和可拖动的用量悬浮窗。

> [!IMPORTANT]
> **Go 订阅目前无法通过本插件在 DSH 中生成。** 已观察到 Command Code 服务端对这类请求返回 `403 FORBIDDEN`。[Go 套餐说明](https://commandcode.ai/docs/plans/go#command-code-only)规定，Go 仅限官方 CLI、桌面端和 VS Code 扩展。DSH 版本兼容、模型出现在列表中、换模型或切换插件里的套餐选项，都不代表有生成权限。
>
> **已安装的用户**：Go 额度可在官方客户端使用；DSH 内可切换到其他已配置的模型，并保留用量浮窗（只要只读用量接口仍可访问）。如果你有第三方 API 调用权限，请按 [Command Code 套餐说明](https://commandcode.ai/pricing) 使用官方 Provider API；本插件不会自动切换到该 API。

> 由 **DeepSeek（大肥鱼）** 编写。它是一个标准的 DSH 双半边插件：Host 侧注册模型
> provider 和用量接口，Client 侧在 Web 界面挂一个悬浮窗。

> 本插件与 Command Code 官方无关。现有模型适配器使用未公开文档化的 `/alpha/generate`，
> 不是官方 Provider API，也不会授予任何套餐权限。

## 协议与套餐权限

Command Code 的不同套餐能力不同：

- Provider / GOAT / Pro / Max 等套餐可以使用 `https://api.commandcode.ai/provider/v1`
  的 Provider API。
- **Go** 套餐不提供第三方 API 访问权限。
- DSH 本身只接受注册到 `ctx.llm` 的适配器，不会自动调用某个外部 CLI。

本插件在 DSH 进程内注册一个 `commandcode-go` provider，把 DSH 的
`GenerateOptions` 转换成 CLI 的 alpha envelope，再把 NDJSON 事件流转换回 DSH
的 `StreamChunk`。它不是本地 HTTP 反向代理，不需要额外启动端口或后台进程。

## 功能

- 实时读取 Command Code 模型目录，按套餐过滤；离线时使用内置 Go 模型列表兜底。
- 模型适配器实现了文本、图片输入、工具调用、工具结果、reasoning effort 和流式输出；实际生成仍取决于上游授权。
- 正确回放历史 reasoning（DeepSeek thinking 模式工具循环必需）。
- 图片按 1568 长边、1 MiB 编码上限压缩；总图片预算 20 MiB。
- 网关级输出上限 131072；`moonshotai/Kimi-K3.1-Pro` 自动省略固定 temperature。
- 设置页由 DSH 根据插件 `Config` 自动生成，API key 字段为 write-only secret。
- Web 端的可拖动用量悬浮窗：额度、5 小时 / 每周窗口、本期请求与 token 统计。
- 独立的 **Command Code 设置页**：API key、模型选择器展示哪些模型、手动刷新模型目录、
  悬浮窗开关与刷新/避让设置。

## 安装

### 通过插件名称安装（推荐）

已经发布到 npm：[dsh-commandcode-go](https://www.npmjs.com/package/dsh-commandcode-go)。
在 DSH 插件页直接填写包名，或执行：

```bash
dsh plugin --profile <profile> add dsh-commandcode-go
```

插件名就是 npm 包名。安装后重启或重载 profile，悬浮窗会随插件一起出现。
如果需要固定版本，也可以用 `dsh plugin add dsh-commandcode-go@0.5.0`。

`0.5.0` 支持 DSH `0.2.1-rc.2` 至 `0.2.x`，以及 `0.3.0-rc.2` 至 `0.3.x`（含预发布版本）。
该版本已按 DSH 0.3 的图片请求目标结构更新，并在真实 DSH 0.3 环境中验证 Host 路由、
插件资产与用量悬浮窗加载。

本地目录安装方式适合改源码或离线环境。

### 本地目录（普通 profile）

```bash
dsh plugin --profile <profile> add link:/absolute/path/to/dsh-commandcode-go
```

例如：

```bash
dsh plugin --profile web add link:~/dsh-commandcode-go
```

然后在 DSH 的 **Settings → Plugins → Command Code Go** 中填写 API key，重启或
重新加载 profile。

### DSH Desktop

Desktop 的 `desktop` profile 由 Electron 管理，`dsh plugin --profile desktop` 会拒绝
执行。可以手动安装：

1. 把整个 `dsh-commandcode-go` 目录复制到
   `~/.dsh/profiles/desktop/node_modules/dsh-commandcode-go`。
2. 编辑 `~/.dsh/profiles/desktop/package.json`，在
   `dsh.profile.bundles` 末尾加入 `"dsh-commandcode-go"`。
3. 重启 DSH Desktop。插件自带的 `cordis.patch.yml` 会把自己插入 loader。

开发时可以把这个目录软链到 `node_modules/dsh-commandcode-go`，这样修改源码后只需
重启（或重载插件），不必反复复制。用量悬浮窗是独立的 Client 半边，首次安装或
升级后必须让 Host 重新加载插件才会出现。

如果桌面端提供“从本地目录安装插件”的入口，也可以直接选择本目录。

## 配置

日常请用 **Settings → Command Code** 页面；下面的字段仍可在 profile patch 里手写，
用于批量部署或版本固定。

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `apiKey` | 空 | Command Code API key，通常以 `user_` 开头。secret 字段，保存后不回显。 |
| `apiKeyEnv` | `CMD_API_KEY` | `apiKey` 为空时读取的环境变量；也会尝试 `COMMAND_CODE_API_KEY`。 |
| `baseURL` | `https://api.commandcode.ai/provider/v1` | 只取 origin，拼成 `/alpha/generate`。 |
| `alphaVersion` | `1.88.3` | 发送为 `x-command-code-version`。 |
| `plan` | `individual-go` | 模型过滤：`individual-go`、`individual-goat`、`individual-pro`、`individual-provider`、`individual-max`、`all`。 |
| `models` | 空数组 | 为空时使用实时目录；非空时严格按给定 id/顺序提供模型。 |
| `defaultMaxTokens` | `32768` | 默认输出上限，最终还会被模型上限、上下文和 131072 网关上限收紧。 |
| `defaultContextWindow` | `262144` | 目录缺少 context_length 时的兜底值。 |
| `streamTimeoutMs` | `300000` | 单次 alpha 流超时。 |
| `retries` | `3` | 交给 DSH 的可重试次数。 |
| `hiddenModels` | 空数组 | 不在模型选择器中展示的模型 id；由设置页维护。 |
| `usageWidget` | `true` | 是否在 Web 界面显示用量悬浮窗。 |
| `usageRefreshSeconds` | `60` | 悬浮窗自动刷新间隔（秒），范围 15–3600。 |
| `usageTopInset` | `56` | 浮窗顶部最小避让高度（像素），范围 40–200，避免与桌面窗口标题栏拖动区冲突。 |

插件会在 **Models** 页面注册 provider `commandcode-go`；以下仅为模型 ID 示例，能看到或选中它们不代表可以生成：

- `deepseek/deepseek-v4-flash`
- `deepseek/deepseek-v4-pro`
- `moonshotai/Kimi-K3`
- `gpt-6-luna`
- `z-ai/glm-5.3-flash`

## API key 与登录

本插件接受 Command Code 的 `user_...` API key，解析顺序为：

1. Settings 里的 `apiKey`；
2. `apiKeyEnv`（默认 `CMD_API_KEY`），以及 `COMMAND_CODE_API_KEY`；
3. Command Code CLI 的登录文件 `~/.commandcode/auth.json`。

因此，如果你已经用官方 CLI 登录过，通常不需要再手动填 key；插件会读取其中的
`apiKey` / `accessToken` / `token` 字段。也可以通过 `COMMANDCODE_AUTH_FILE`
指定其他路径。

能读到 CLI 凭据或查询用量，不代表该凭据获准在 DSH 中生成；仅有 Go 订阅时，请在官方客户端使用订阅额度。

不要把 API key 提交到仓库。插件的 secret 字段只写入当前 profile 的 patch，
读取设置时会脱敏。

## 设置页

**Settings → Command Code** 是插件自己的设置页（生成式插件表单已通过
`settings.configure({ auto: false })` 关闭，避免同一份配置出现两套入口）：

- **API Key**：输入并保存 `user_...` key；页面只显示“已配置/未配置”和来源
  （设置文件 / 环境变量 / CLI 登录文件），不会回显 key。
- **模型选择器展示**：列出当前套餐目录里的模型，取消勾选即可把它从 DSH 的模型
  选择器中隐藏；新目录出现的模型默认显示。“全部显示”可一键恢复。
- **刷新模型列表**：强制重新拉取 Command Code 目录并通知 Host 的模型选择器刷新，
  不需要重启 DSH。
- **套餐与悬浮窗**：切换套餐（影响目录过滤）、开关用量悬浮窗（保存后当前页面立即隐藏/显示）、调整刷新间隔与顶部避让高度。

设置保存在 `$DSH_HOME/dsh-commandcode-go.json`（默认 `~/.dsh/`，权限 0600），
读取时覆盖到插件配置之上、立即生效，不写 profile patch。生成式插件表单已被关闭；
`baseURL`、`alphaVersion`、`models`、`retries` 等高级字段仍在 profile patch 中手写
（见下表），设置页没有覆盖的字段继续沿用 patch 的值。

## 用量悬浮窗

浮窗刷新只通过 HTTP GET 读取 Command Code 的账单、额度和历史用量，不发送提示词、不调用模型，也不消耗模型推理 token。浮窗显示的 token 数是账户已有的用量统计，无需安装 PowerShell。

插件在 Web 界面注册了一个浮动窗口，数据来自插件自己的只读路由
`/dsh-commandcode-go/usage`；API key 只留在 Host 进程里，不会进入浏览器。

- 按住卡片任意位置（按钮和链接除外）即可拖动，位置与折叠状态保存在浏览器 localStorage。
- 标题栏的刷新按钮立即拉取；其余时间按 `usageRefreshSeconds` 自动刷新（Host 侧
  另有约 20 秒缓存，避免频繁打到上游）。
- 展开后可切换“订阅”和“API / 按量”页签，缩小、重新展开和刷新后保留所选页签。
- 订阅页只显示本期订阅余额与已用百分比；五小时和每周限额分别展示用量与重置倒计时。
- 订阅迷你浮球上方短弧表示五小时限额，下方长弧表示周限额；已用部分为浅灰色，
  剩余部分为主题色，中央显示本期订阅总额度的已用百分比。悬停可查看余额和窗口详情。
- API 页与迷你浮球显示购买额度的剩余金额，赠送额度另列，不与订阅合并。
  上游未提供 API 独立累计消耗时不推算其百分比；请求数与 token 统计标为账户合计。
- `plan`（包括 `individual-provider`）只筛选模型目录，页签只切换展示，两者都不是扣费来源开关。
- 已修复新浏览器、缺失或损坏位置记录引起的拖动失效，并处理触屏、取消、失焦和
  捕获丢失后的事件清理；页签高度变化和窗口缩放后会重新限制位置。
- “查看账单与用量”跳转到你的 Command Code billing 页面。
- 不想看时，在 **Settings → Plugins → Command Code Go** 关闭 `usageWidget` 并保存，
  当前页面的浮窗会立即隐藏；刷新页面后也不会再出现。

窗口本身是 Client 插件（`client.js` + `dsh.client`），挂在布局的
`shell.overlay` 槽位上，因此换页面不会丢失；它只读取 `whoami`、`credits`、
`subscriptions`、`usage/summary` 四个 alpha 接口，不发送任何对话内容。

## 它是怎么做的

更细的模块划分、路由契约和 Client 生命周期见 [docs/architecture.md](docs/architecture.md)。

插件是一个标准的 DSH bundle，Host 与 Client 两个半边各司其职：

```text
Browser overlay  ──GET /dsh-commandcode-go/usage──▶  Host route (lib/index.js)
                                                          │
                                                          ▼
                                                   lib/usage.js
                                                          │  Bearer key（只在 Host）
                                                          ▼
                                            api.commandcode.ai alpha 接口
                                                          │
                                                          ▼
                                              投影后的 JSON（不含 key）
```

- **Host / 模型**：`lib/adapter.js` 把 DSH 的 `GenerateOptions` 转成 Command Code CLI
  使用的 `/alpha/generate` envelope，再把 NDJSON 事件流还原成 `StreamChunk`，通过
  `ctx.llm.registerAdapter` 注册为 `commandcode-go` provider。
- **Host / 用量**：`lib/usage.js` 只读 `whoami`、`billing/credits`、
  `billing/subscriptions`、`usage/summary` 四个 alpha 接口，算出额度池、5 小时 /
  每周窗口和到期状态；`lib/index.js` 用 `webServer.register` 暴露
  `/dsh-commandcode-go/usage`，带 20 秒缓存。API key 只在这里使用，浏览器拿不到。
- **Client**：`client.js` 通过 `dsh.client` 声明和 `window.__ModuleLoader__.load`
  的 lazy factory 加载，注册到布局的 `shell.overlay` 槽位。它只负责轮询 Host 路由、
  渲染卡片、处理拖动/折叠/本地持久化。
- **配置**：`lib/config.js` 手写 schema，DSH 设置页据此自动生成表单；`usageWidget`、
  `usageRefreshSeconds` 和 `usageTopInset` 也在其中。

## 开发与测试

```bash
cd dsh-commandcode-go
node --test
```

仓库自带 GitHub Actions 工作流（目前手动触发：`workflow_dispatch`），它只负责跑同一套
`node --test`，不参与插件运行。本地测试才是发布前的判据。

测试覆盖：

- Config 默认值、secret/volatile schema、URL/plan 校验；
- alpha thread id、envelope、system `" "`、reasoning 回放、131072 clamp；
- NDJSON/SSE 解析、文本/reasoning/工具块生命周期、usage、finish、错误分类；
- 模型目录过滤/别名/离线兜底；
- adapter 注册、retry policy、图片缺省、固定 temperature 模型；
- 用量投影（额度池、窗口、周期）、缺 key / 401 / 429 降级、Host 路由注册；
- 设置页路由（读取/保存/刷新）、模型隐藏过滤、拒绝隐藏全部模型。

## 协议要点

请求：

```json
{
  "config": {
    "workingDir": "",
    "date": "YYYY-MM-DD",
    "environment": "external",
    "structure": [],
    "isGitRepo": false,
    "currentBranch": "",
    "mainBranch": "",
    "gitStatus": "",
    "recentCommits": []
  },
  "memory": "",
  "taste": "",
  "skills": "",
  "permissionMode": "standard",
  "params": {
    "model": "deepseek/deepseek-v4-flash",
    "system": " ",
    "messages": [],
    "tools": [],
    "stream": true,
    "max_tokens": 32768
  },
  "threadId": "uuid-v5"
}
```

- `params.system` 至少要有一个空格，否则上游会注入自己的大段默认提示词。
- `threadId` 必须是 UUID；插件用 conversation/session id 派生稳定的 UUID v5，保持
  provider 前缀缓存命中。
- 历史 assistant reasoning 必须以 `{"type":"reasoning","text":...}` 放在 content 中回放。
- 响应是 NDJSON；插件也兼容 SSE `data:` 前缀和 `[DONE]`。

## 已知限制

- alpha 传输未文档化，Command Code 改动后可能需要更新 `alphaVersion` 或适配事件。
- 仅支持文本/图片；文件输入会由 DSH 转成文本句柄，不会作为二进制上传。
- 图片只扫描消息顶层 content；工具结果里的图片目前不会额外拆分。
- 不内置浏览器登录；使用 Settings key、环境变量或 CLI 的 `~/.commandcode/auth.json`。
- 用量接口同样是未文档化的 alpha 接口，Command Code 改版后悬浮窗可能先失效；
  失败时窗口会显示原因，但不会影响模型调用。
- 不重试；重试由 DSH 的 `providerRetryPolicy` 负责。

## License

MIT。协议行为参考了 Command Code CLI 的公开可观察行为，以及
`Mars-Sea/dsh-commandcode-provider` 与 `patlux/pi-commandcode-provider` 的 MIT
实现说明；本项目没有复制其代码。
