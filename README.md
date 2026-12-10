# @elysium/hoarding-calico

**中文定位：** Elysium/Hoarding-Calico · 掠集之兽

> **套件说明**：本插件是 [Elysium-Harness](https://github.com/TriSeTide/Elysium-Harness)（ElyH）套件的一部分；在父仓库 [TriSeTide/Elysium-Harness](https://github.com/TriSeTide/Elysium-Harness) 中配合整套 ElyH 插件使用效果最佳。

把飞书、KOOK 和 QQ(NapCat) 的入站消息收进 DSH/ElyH：一个统一入站管线、一个
`channel_reply` 回复工具、一个「设置 → 消息入站」页面，以及独立模式与托管模式两种投递方式。

## 简介

- **统一三种 IM 渠道**：飞书长连接、KOOK Gateway、NapCat OneBot WebSocket 共用同一套
  标准化入站事件，模型看到的内容格式一致。
- **一个回复工具**：所有渠道都通过 `channel_reply` 回复，用入站消息里的
  `[回复对象]` 原样填入 `target`，无需为每个平台记一套工具。
- **两种运行模式**：托管模式向 DaybreakSentinel 注册三个可订阅事件；独立模式自己维护
  订阅、批处理与待投递队列。DaybreakSentinel 缺失时自动停留在独立模式。
- **凭据隔离**：账号密钥只存 `ctx.credentials`，状态文件与 Client 侧永不出现明文。
- **自带配置页**：账号、连接状态、凭据、订阅、NapCat 发现/扫码登录/一键接入都在
  「设置 → 消息入站」里完成，另附飞书 / KOOK / QQ 的配置教程标签页。

## 环境要求

| 项 | 要求 |
|---|---|
| DSH | `>=0.2.2-rc.5 <0.3.0`（`engines.dsh`） |
| Node.js | `>=24.9.0`（`engines.node`） |
| 必需服务 | `attachments`、`credentials`（Cordis 注入） |
| 可选服务 | `daybreakSentinel`（托管模式）、`sessionController` / `sessionQuery`（独立模式投递与会话选择）、`relentlessSword`（工具中文显示名） |
| 可选插件 | `@elysium/daybreak-sentinel`（托管模式与 ElyH 会话群组）、`@elysium/relentless-sword`（工具中文名） |

## 安装

把插件装进某个 DSH profile（`<profile>` 换成你的 profile 名）：

```sh
# 发布到 npm 之后
dsh plugin --profile <profile> add @elysium/hoarding-calico@0.1.0

# 直接从 GitHub 安装（等同当前 main 的构建产物）
dsh plugin --profile <profile> add github:TriSeTide/dsh-hoarding-calico

# 开发态：先在本仓库 build/bundle，再 link 绝对路径
dsh plugin --profile <profile> add link:/absolute/path/to/dsh-hoarding-calico
```

`dsh plugin add` 会同时写入 profile 的依赖与 `dsh.profile.bundles` 行。仓库内的
[`lib/`](lib) 已随包提交，因此 GitHub 安装和 link 安装都不需要先构建。

## 配置

[`cordis.patch.yml`](cordis.patch.yml) 挂载一个 bundle 行（Host 服务 + Web 设置页）：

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
| `stateDir` | 必填 | 状态目录绝对路径，状态文件为 `<stateDir>/hoarding-calico-state.json` |
| `batchMs` | `1000` | 独立模式批处理的静默窗口（毫秒） |
| `maxWaitMs` | `5000` | 一批入站消息的最大等待（毫秒） |
| `maxPending` | `200` | 入站待处理队列上限 |
| `maxRecentInbound` | `500` | 最近入站记录上限；回复目标校验与默认引用都基于它 |
| `maxDeliveries` | `500` | 待投递队列上限 |
| `replyApproval` | `true` | 发送前是否走内建审批；仓库示例 patch 设为 `false`（由部署侧审批策略承担） |

`stateDir` 不可省略；目录不存在时插件首次启动会创建。其余队列参数按条数截断，
不会因为长期运行无限增长。

## 使用

### 页面入口

**设置 → 消息入站**（slot `settings.section`，id `hoarding-calico`，order 30）。
页面包含六个标签：概览、飞书、KOOK、QQ、订阅、配置教程；托管模式下「订阅」标签隐藏。

### 典型步骤

1. **添加账号**：进入对应渠道标签 → 「添加账号」→ 填写公开配置 → 保存。
   - 飞书：`App ID`、`API 地址`；`App Secret` 在保存时写入凭据。
   - KOOK：`Bot Token`（写入凭据）、`API 地址`、是否使用 KMarkdown、是否引用原消息。
   - QQ：连接方式（`reverse` NapCat 主动连本插件 / `direct` 本插件连 NapCat）、
     `host`、`port`、`QQ 号`、`NapCat WebUI 地址`、OneBot `access token`、`WebUI token`。
2. **验证连接**：保存后点「测试连接」，状态变为「已连接」后再发一条私聊/群消息确认入站。
3. **QQ 辅助操作**：「自动发现本机 NapCat」→「使用这个 NapCat」；或「扫码登录 QQ」；
   或「一键接入 NapCat」自动写入/更新 `elyh-hoarding-calico` 的 OneBot 客户端配置。
   反向监听默认 `127.0.0.1:8098`。
4. **独立模式订阅**：在「订阅」页添加订阅，选择渠道、账号（或全部账号）、会话范围
   （全部 / 私聊 / 群聊 / 指定会话 ID）与目标 DSH 会话。消息作为用户输入进入目标会话，
   可能触发一轮回复；同一消息只投递一次，连续消息按 `batchMs`/`maxWaitMs` 合并。
5. **托管模式**：先启用 `@elysium/daybreak-sentinel` 并把目标会话加入 ElyH 会话群组，
   再在页面顶部打开托管模式。插件随即注册三个可订阅事件，之后到 DaybreakSentinel 的
   「事件」页订阅对应 kind；托管模式不使用本地订阅。
6. **模式切换限制**：还有待投递消息时切换会被拒绝（`modePending`）；DaybreakSentinel
   消失后托管模式暂停，需手动切回独立模式。

### 模型侧回复

每条入站内容开头是两行可直接复制的上下文：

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

`messageId` 省略时使用该账号/会话最近一条入站消息；返回 `{ ok, messageId?, error? }`。
目标必须是最近入站记录中的真实会话，防止误发到任意渠道。

### 托管事件

| kind | 中文名 | 渠道 |
|---|---|---|
| `hoarding-calico.feishu.message` | 飞书消息 | 飞书 |
| `hoarding-calico.kook.message` | KOOK 消息 | KOOK |
| `hoarding-calico.qq.message` | QQ 消息 | QQ(NapCat) |

## 数据与权限

- **状态文件**：`<stateDir>/hoarding-calico-state.json`（version 1）。保存账号公开配置、
  订阅、游标、待处理/待投递队列、去重表、最近入站与最近会话、最近错误；写入串行且原子
  （临时文件 + rename）。不保存任何密钥。
- **凭据**：key 为 `hoarding-calico/<accountId>`，record 类型 `grant`，payload 为
  `{ appSecret?, botToken?, accessToken?, webuiToken? }`。只有 `describeRecord` 的
  `configured` 布尔值会到 Client；页面显示「已配置，留空保持不变」，留空不会覆盖旧密钥。
- **审批**：`channel_reply` 默认在 `tools/pre-execute` 上请求审批（「向外部 IM 渠道发送回复」）；
  `replyApproval: false` 会关闭这层内建审批。
- **平台权限**：
  - 飞书：企业自建应用 + 机器人能力；`im:message.p2p_msg:readonly`、
    `im:message.group_at_msg:readonly`（需要群内全部消息时加 `im:message.group_msg`）、
    `im:resource`；事件订阅用「长连接」+ `im.message.receive_v1`；发布应用版本。
  - KOOK：Bot Token；机器人需查看频道、发送消息权限；Gateway 长连接，无需公网回调。
  - QQ/NapCat：本机 NapCat 与 OneBot WebSocket 连接；WebUI token 仅在扫码/一键接入时使用。
- **入站上限**：单事件 65,536 字节、单条文本 16,384 字符、每条消息最多 4 张图片；
  超限按错误拒绝并记录最近错误，不会静默截断。

## 开发

```sh
pnpm install
pnpm run typecheck
pnpm test
pnpm run build    # tsc：Host 产物到 lib/
pnpm run bundle   # tsdown：浏览器侧 lib/client.js（预设 vendored 在 build/）
```

- 浏览器侧打包使用 [`build/tsdown.client.ts`](build/tsdown.client.ts)，是 DSH 官方
  `tsdown.client.ts` 及其依赖的 vendored 副本，只调整了相对 import 与仓库根目录。
- 测试使用 [`tests/`](tests) 下的 6 个 spec（14 个用例），vitest 预设见
  [`vitest.shared.ts`](vitest.shared.ts)。
- 本仓库是单包 pnpm workspace；所有 `@deepseek-ai/*` 依赖来自 npm，不引用 Elysia-Harness 的
  workspace 或 `dsh/` 源码。

## English

见 [README.en.md](README.en.md)。

## License

MIT
