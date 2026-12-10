# @elysium/hoarding-calico

**显示名：** Elysium/Hoarding-Calico · 掠集之兽

Hoarding-Calico 是一个 DSH 插件，在本机连接飞书、KOOK 和 QQ(NapCat)，把收到的私聊与群聊消息变成 DSH 会话里的用户输入；当模型需要回复时，它调用 `channel_reply`，插件再把文本发回原渠道。整个链路只使用本机出站连接或本机监听，不需要公网回调地址，也不依赖外部消息中转服务。

## 用途

- **让 DSH 直接收发 IM 消息**：不必在客户端和机器人之间来回切换，消息进入会话、回复回到原聊天。
- **把 IM 当作 DSH 的输入/输出通道**：私聊、群里 @ 机器人、指定群消息都可以成为一次会话输入。
- **统一多个平台的回复方式**：飞书、KOOK、QQ 共用同一个 `channel_reply` 工具，模型不用记每个平台的 API 差异。
- **没有公网入口也能用**：飞书长连接、KOOK Gateway、NapCat WebSocket 都在本机完成，适合家用电脑、内网或没有公网 IP 的部署。
- **适合**：想用 DSH 处理 IM 消息的个人用户、小团队，以及需要在本机把 QQ 小号或机器人接入会话的开发者。

## 优势

- **一套归一化入站格式**：三个平台的消息都变成同样的 `[来源]` 行加 `[回复对象]` JSON，模型侧只学一种格式；对比逐平台手写解析，少三套分支。
- **一个回复工具，带目标校验**：`channel_reply` 只接受最近入站记录中真实存在的渠道/账号/会话，避免把回复发到任意会话；目标不存在时直接返回失败，不产生外部副作用。
- **凭据与状态分离**：App Secret、Bot Token、OneBot token 只存宿主的 `credentials` 服务，状态文件与页面都不出现明文；页面最多显示「已配置」。
- **耐久且收敛**：状态写入串行、以临时文件加 rename 原子落盘；入站、投递、去重、最近记录都有条数上限，长期运行不会无限增长。
- **失败可见、可恢复**：每个账号有明确状态（已连接/连接中/需要凭据/需要扫码/错误/已暂停），断线会自动重连；QQ 还提供本机 NapCat 发现、扫码登录与一键写入 OneBot 配置，省掉手工改配置。

## 功能

### 渠道接入

| 渠道 | 接入方式 | 需要的配置 | 入站与回复 |
|---|---|---|---|
| 飞书 | 长连接（Lark SDK `WSClient`） | `App ID`、`App Secret`、可选 `API 地址` | 接收私聊与群聊消息，下载消息图片；发送文本回复 |
| KOOK | Gateway WebSocket 长连接 | `Bot Token`、可选 `API 地址` | 接收私聊与频道消息；可选 KMarkdown、回复时引用原消息；发送文本回复 |
| QQ(NapCat) | 反向 WebSocket（默认监听 `127.0.0.1:8098`）或正向连接 NapCat | `host`、`port`、可选 `access token`、可选 `WebUI token` | 接收私聊与群聊消息、图片；发送文本回复；支持本机发现、扫码登录、一键接入 |

### 入站管线

- 统一解析文本与图片，生成带来源行的内容：`[来源] 飞书 · 账号 … · 会话 … · 消息 … · 发送者 …`，下一行是可直接复制的 `[回复对象]` JSON。
- 同一条入站消息只处理一次（按渠道消息 id 去重）。
- 独立模式下按 `batchMs`/`maxWaitMs` 合并连续消息，写入耐久待投递队列后进入目标 DSH 会话；发送失败保留在队列中重试。
- 维护最近入站与最近会话视图，供回复目标校验和设置页概览使用。

### 回复工具

`channel_reply` 是本插件唯一的模型工具：

| 参数 | 类型 | 说明 |
|---|---|---|
| `target.channel` | `feishu` / `kook` / `qq` | 从入站消息的 `[回复对象]` 复制 |
| `target.account` | string | 账号 id |
| `target.conversation` | string | 会话 id |
| `target.messageId` | string，可选 | 引用哪条入站消息；省略时取该账号/会话最近一条 |
| `content` | string | 要发送的正文，保留换行 |

返回 `{ ok, messageId?, error? }`。默认在发送前请求一次审批（`tools/pre-execute`），可通过配置关闭。

### 设置页

**设置 → 消息入站**（slot `settings.section`）提供：

- 概览：运行模式、待处理/待投递数量、最近会话。
- 飞书 / KOOK / QQ 标签：账号的增删改、连接状态、测试连接、凭据是否已配置。
- QQ 辅助：自动发现本机 NapCat、扫码登录、一键接入 NapCat 的 OneBot 配置。
- 订阅：独立模式下的渠道/账号/会话范围与目标 DSH 会话。
- 配置教程：飞书、KOOK、QQ 的权限与操作步骤。

### 运行模式

- **独立模式（默认）**：插件自己维护订阅、批处理与待投递队列，把消息投递到指定的 DSH 会话；只需要宿主提供 `sessionController`（可选 `sessionQuery` 用于会话列表）。
- **托管模式（可选）**：当宿主提供 `daybreakSentinel` 服务时，可以把三个渠道的消息注册为可订阅事件类型（`hoarding-calico.feishu.message`、`hoarding-calico.kook.message`、`hoarding-calico.qq.message`），由该服务负责分发；没有这个服务时插件保持独立模式。托管模式不使用本地订阅。

## 环境要求

| 项 | 要求 |
|---|---|
| DSH | `>=0.2.2-rc.5 <0.3.0`（`engines.dsh`） |
| Node.js | `>=24.9.0`（`engines.node`） |
| 必备服务 | `attachments`、`credentials` |
| 可选服务 | `sessionController`/`sessionQuery`（独立模式投递与会话选择）、`daybreakSentinel`（仅托管模式） |
| 网络 | 可访问飞书开放平台 / KOOK API；QQ 需要本机运行 NapCat |

## 安装

把插件装进某个 DSH profile（`<profile>` 换成你的 profile 名）：

```sh
# 发布到 npm 之后
dsh plugin --profile <profile> add @elysium/hoarding-calico@0.1.0

# 直接从 GitHub 安装（仓库内已提交 lib/ 构建产物）
dsh plugin --profile <profile> add github:TriSeTide/dsh-hoarding-calico

# 开发态：先在本仓库 build/bundle，再 link 绝对路径
dsh plugin --profile <profile> add link:/absolute/path/to/dsh-hoarding-calico
```

`dsh plugin add` 会同时写入 profile 的依赖与 `dsh.profile.bundles` 行。

## 配置

[`cordis.patch.yml`](cordis.patch.yml) 挂载一个 bundle 行：

```yaml
- insert:
    - id: elysia-hoarding-calico
      name: '@elysium/hoarding-calico'
      config:
        stateDir: !!js dshHomePath('hoarding-calico')
        replyApproval: false
```

| 配置项 | 默认值 | 说明 |
|---|---|---|
| `stateDir` | 必填 | 状态目录绝对路径；状态文件为 `<stateDir>/hoarding-calico-state.json` |
| `batchMs` | `1000` | 独立模式批处理静默窗口（毫秒） |
| `maxWaitMs` | `5000` | 一批消息的最大等待（毫秒） |
| `maxPending` | `200` | 入站待处理队列上限 |
| `maxRecentInbound` | `500` | 最近入站记录上限（回复目标校验基于它） |
| `maxDeliveries` | `500` | 待投递队列上限 |
| `replyApproval` | `true` | 发送前是否走内建审批；示例 patch 设为 `false` |

`stateDir` 不可省略；目录不存在时首次启动会创建。其余队列参数按条数截断，长期运行不会无限增长。

## 使用

1. **打开页面**：设置 → 消息入站。
2. **添加账号**：进入对应渠道标签 → 「添加账号」→ 填写公开配置 → 保存。
   - 飞书：`App ID`、`API 地址`；`App Secret` 在保存时写入凭据。
   - KOOK：`Bot Token`（写入凭据）、`API 地址`、是否使用 KMarkdown、是否引用原消息。
   - QQ：连接方式（`reverse` = NapCat 连本插件，`direct` = 本插件连 NapCat）、`host`、`port`、`QQ 号`、`NapCat WebUI 地址`、OneBot `access token`、`WebUI token`。
3. **验证连接**：保存后点「测试连接」，状态变为「已连接」后发一条私聊或群消息确认入站。
4. **QQ 辅助（可选）**：「自动发现本机 NapCat」→「使用这个 NapCat」；或「扫码登录 QQ」；或「一键接入 NapCat」写入/更新 `elyh-hoarding-calico` 的 OneBot 客户端配置。
5. **建立投递**：
   - 独立模式：在「订阅」页添加订阅，选择渠道、账号（或全部）、会话范围（全部/私聊/群聊/指定会话 ID）与目标 DSH 会话。消息进入该会话，可能触发一轮回复。
   - 托管模式（可选）：需要 `daybreakSentinel` 服务；打开后由该服务分发三个事件类型，本地订阅不再生效。
6. **模式切换**：还有待投递消息时切换会被拒绝；托管模式的服务消失后需要手动切回独立模式。

### 模型如何回复

入站内容示例：

```text
[来源] 飞书 · 账号 feishu-work · 会话 feishu:chat:oc_xxx · 消息 om_xxx · 发送者 张三
[回复对象] {"channel":"feishu","account":"feishu-work","conversation":"feishu:chat:oc_xxx","messageId":"om_xxx"}
...
```

模型调用一次 `channel_reply`：

```json
{
  "target": {
    "channel": "feishu",
    "account": "feishu-work",
    "conversation": "feishu:chat:oc_xxx",
    "messageId": "om_xxx"
  },
  "content": "收到，我来处理。"
}
```

## 数据与权限

- **状态文件**：`<stateDir>/hoarding-calico-state.json`（version 1）。保存账号公开配置、订阅、游标、待处理/待投递队列、去重表、最近入站与最近会话、最近错误；写入串行且原子。不保存任何密钥。
- **凭据**：key 为 `hoarding-calico/<accountId>`，record 类型 `grant`，payload 为 `{ appSecret?, botToken?, accessToken?, webuiToken? }`。只有 `configured` 布尔值会到页面；已配置时留空不会覆盖旧密钥。
- **审批**：`channel_reply` 默认在 `tools/pre-execute` 请求审批（「向外部 IM 渠道发送回复」）；`replyApproval: false` 关闭这层内建审批。
- **平台权限**：
  - 飞书：企业自建应用 + 机器人能力；`im:message.p2p_msg:readonly`、`im:message.group_at_msg:readonly`（需要群内全部消息时加 `im:message.group_msg`）、`im:resource`；事件订阅使用「长连接」+ `im.message.receive_v1`；发布应用版本。
  - KOOK：Bot Token；机器人需查看频道、发送消息权限；Gateway 长连接，无需公网回调。
  - QQ/NapCat：本机 NapCat 与 OneBot WebSocket；WebUI token 仅在扫码/一键接入时使用。
- **入站上限**：单事件 65,536 字节、单条文本 16,384 字符、每条消息最多 4 张图片；超限会被拒绝并记录最近错误，不会静默截断。

## 开发

```sh
pnpm install
pnpm run typecheck
pnpm test
pnpm run build    # tsc：Host 产物到 lib/
pnpm run bundle   # tsdown：浏览器侧 lib/client.js
```

- 浏览器侧打包使用 [`build/tsdown.client.ts`](build/tsdown.client.ts)（DSH 官方客户端打包预设的 vendored 副本，仅调整相对 import 与仓库根目录）。
- 测试在 [`tests/`](tests) 下，共 6 个 spec / 14 个用例；共享的 TypeScript 装饰器预设见 [`vitest.shared.ts`](vitest.shared.ts)。
- 本仓库是单包 pnpm workspace，所有 `@deepseek-ai/*` 依赖来自 npm。

## English

见 [README.en.md](README.en.md)。

## License

MIT
