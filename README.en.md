# @elysium/hoarding-calico

**Display name:** Elysium/Hoarding-Calico · 掠集之兽

Hoarding-Calico is a DSH plugin that connects to Feishu, KOOK, and QQ(NapCat) from your machine, turns incoming private and group messages into user input for a DSH session, and sends replies back to the original chat through the `channel_reply` tool. It uses only local outbound connections or a local listener: no public callback URL and no external message relay.

## Why use it

- **Talk to DSH from your IM client**: messages arrive in a session and replies go back to the same chat; no app switching.
- **Use IM as DSH input/output**: private chats, group mentions, or selected group messages can all become session input.
- **One reply path for three platforms**: Feishu, KOOK, and QQ share the same `channel_reply` tool, so the model does not need per-platform API knowledge.
- **Works without a public endpoint**: Feishu long connection, KOOK Gateway, and NapCat WebSocket all run locally, which fits home PCs, intranets, and deployments without a public IP.
- **Fits**: individuals or small teams that want DSH to handle IM messages, and developers attaching a local QQ account or bot to a session.

## Benefits

- **One normalized inbound format**: every platform yields the same `[source]` line plus `[reply target]` JSON, so the model learns one format instead of three parsers.
- **One reply tool with target validation**: `channel_reply` only accepts a channel/account/conversation that exists in recent inbound records; an unknown target fails with no external side effect.
- **Credentials separated from state**: App Secret, Bot Token, and OneBot tokens live only in the host `credentials` service; the state file and the page never show them.
- **Durable and bounded**: state writes are serialized and atomic (temp file + rename); inbound, delivery, dedupe, and recent-record collections all have count caps, so long-running installs do not grow without bound.
- **Visible, recoverable failures**: each account has an explicit state (connected / connecting / credentials required / login required / error / paused) and reconnects automatically; QQ also offers local NapCat discovery, QR login, and one-click OneBot setup.

## Features

### Channels

| Channel | Connection | Configuration | Inbound and reply |
|---|---|---|---|
| Feishu | Long connection (Lark SDK `WSClient`) | `App ID`, `App Secret`, optional `API base URL` | Receives private and group messages, downloads message images; sends text replies |
| KOOK | Gateway WebSocket | `Bot Token`, optional `API base URL` | Receives private and channel messages; optional KMarkdown and quote-reply; sends text replies |
| QQ(NapCat) | Reverse WebSocket (listens on `127.0.0.1:8098` by default) or direct connection to NapCat | `host`, `port`, optional `access token`, optional `WebUI token` | Receives private/group messages and images; sends text replies; local discovery, QR login, one-click setup |

### Inbound pipeline

- Parses text and images into content with a source line (`[source] Feishu · account … · conversation … · message … · sender …`) followed by a copyable `[reply target]` JSON.
- Deduplicates by channel message id, so one message is processed once.
- In standalone mode it batches consecutive messages within `batchMs`/`maxWaitMs`, writes a durable delivery queue, and delivers to the target DSH session; failed sends stay queued for retry.
- Keeps recent inbound and recent conversation views for reply-target validation and the overview tab.

### Reply tool

`channel_reply` is the plugin's only model tool:

| Argument | Type | Meaning |
|---|---|---|
| `target.channel` | `feishu` / `kook` / `qq` | Copy from the inbound `[reply target]` |
| `target.account` | string | Account id |
| `target.conversation` | string | Conversation id |
| `target.messageId` | string, optional | Which inbound message to reference; defaults to the latest for that account/conversation |
| `content` | string | Text to send; newlines preserved |

It returns `{ ok, messageId?, error? }`. By default it asks for approval through `tools/pre-execute` before sending; this can be disabled by configuration.

### Settings page

**Settings → Message inbound** (slot `settings.section`):

- Overview: mode, pending/delivery counts, recent conversations.
- Feishu / KOOK / QQ tabs: account CRUD, connection status, test connection, credential-configured indicator.
- QQ helpers: discover local NapCat, QR login, one-click OneBot setup.
- Subscriptions: channel/account/scope and target DSH session in standalone mode.
- Setup guide: Feishu, KOOK, and QQ permissions and steps.

### Runtime modes

- **Standalone (default)**: the plugin owns subscriptions, batching, and the delivery queue, and delivers into a DSH session; it needs the host `sessionController` (and optional `sessionQuery` for the session picker).
- **Managed (optional)**: when the host provides a `daybreakSentinel` service, the plugin can register the three channel message types as subscribable events (`hoarding-calico.feishu.message`, `hoarding-calico.kook.message`, `hoarding-calico.qq.message`) and that service handles distribution; without it the plugin stays standalone. Managed mode does not use local subscriptions.

## Requirements

| Item | Requirement |
|---|---|
| DSH | `>=0.2.2-rc.5 <0.3.0` |
| Node.js | `>=24.9.0` |
| Required services | `attachments`, `credentials` |
| Optional services | `sessionController` / `sessionQuery` (standalone delivery and session picker), `daybreakSentinel` (managed mode only) |
| Network | Reachable Feishu Open Platform / KOOK API; a local NapCat for QQ |

## Install

```sh
# after an npm release
dsh plugin --profile <profile> add @elysium/hoarding-calico@0.1.0

# straight from GitHub (lib/ build output is committed)
dsh plugin --profile <profile> add github:TriSeTide/dsh-hoarding-calico

# development: build and bundle here, then link the absolute path
dsh plugin --profile <profile> add link:/absolute/path/to/dsh-hoarding-calico
```

`dsh plugin add` writes both the profile dependency and the `dsh.profile.bundles` row.

## Configuration

[`cordis.patch.yml`](cordis.patch.yml):

```yaml
- insert:
    - id: elysia-hoarding-calico
      name: '@elysium/hoarding-calico'
      config:
        stateDir: !!js dshHomePath('hoarding-calico')
        replyApproval: false
```

| Field | Default | Meaning |
|---|---|---|
| `stateDir` | required | Absolute state directory; the document is `<stateDir>/hoarding-calico-state.json` |
| `batchMs` | `1000` | Standalone batch quiet window (ms) |
| `maxWaitMs` | `5000` | Maximum wait for one batch (ms) |
| `maxPending` | `200` | Inbound pending-queue cap |
| `maxRecentInbound` | `500` | Recent inbound cap used for reply-target validation |
| `maxDeliveries` | `500` | Pending delivery cap |
| `replyApproval` | `true` | Ask before sending; the sample patch sets `false` |

## Usage

1. **Open the page**: Settings → Message inbound.
2. **Add an account** in the channel tab.
   - Feishu: `App ID`, `API base URL`; `App Secret` is stored in credentials on save.
   - KOOK: `Bot Token` (credentials), `API base URL`, KMarkdown, quote-reply.
   - QQ: mode (`reverse` = NapCat dials this plugin, `direct` = this plugin dials NapCat), `host`, `port`, `QQ number`, `NapCat WebUI URL`, OneBot `access token`, `WebUI token`.
3. **Verify**: save, click Test connection, then send a private or group message.
4. **QQ helpers (optional)**: discover local NapCat → use it; QR login; or one-click setup, which writes the `elyh-hoarding-calico` OneBot client.
5. **Create delivery**:
   - Standalone: add a subscription with channel, account (or all), scope (all / private / group / specific conversation ids), and a target DSH session. Messages arrive as session input and may trigger a turn.
   - Managed (optional): requires the `daybreakSentinel` service; the service distributes the three event types and local subscriptions stop applying.
6. **Mode switches** are refused while deliveries are pending; if the managed service disappears, switch back to standalone manually.

### How the model replies

```text
[source] Feishu · account feishu-work · conversation feishu:chat:oc_xxx · message om_xxx · sender 张三
[reply target] {"channel":"feishu","account":"feishu-work","conversation":"feishu:chat:oc_xxx","messageId":"om_xxx"}
...
```

```json
{
  "target": {
    "channel": "feishu",
    "account": "feishu-work",
    "conversation": "feishu:chat:oc_xxx",
    "messageId": "om_xxx"
  },
  "content": "On it."
}
```

## Data and permissions

- **State**: `<stateDir>/hoarding-calico-state.json` (version 1) holds public account config, subscriptions, cursors, pending/delivery queues, dedupe map, recent inbound/conversations, and last errors. Writes are serialized and atomic; no secret is stored.
- **Credentials**: key `hoarding-calico/<accountId>`, record kind `grant`, payload `{ appSecret?, botToken?, accessToken?, webuiToken? }`. Only a `configured` boolean reaches the page; an empty field keeps the stored secret.
- **Approval**: `channel_reply` asks through `tools/pre-execute` by default ("Send this reply to the external channel?"); `replyApproval: false` disables it.
- **Platform permissions**:
  - Feishu: custom app with bot capability, `im:message.p2p_msg:readonly`, `im:message.group_at_msg:readonly` (plus `im:message.group_msg` for all group messages), `im:resource`; long-connection subscription to `im.message.receive_v1`; publish an app version.
  - KOOK: Bot Token, view-channel and send-message permissions; Gateway long connection, no public callback.
  - QQ/NapCat: local NapCat plus OneBot WebSocket; WebUI token only for QR login and one-click setup.
- **Limits**: 65,536 bytes per event, 16,384 characters per text, 4 images per message; oversize input is rejected and recorded, never silently truncated.

## Development

```sh
pnpm install
pnpm run typecheck
pnpm test
pnpm run build    # tsc: Host artifacts into lib/
pnpm run bundle   # tsdown: browser lib/client.js
```

[`build/tsdown.client.ts`](build/tsdown.client.ts) is a vendored copy of the DSH client bundle preset, adjusted only for relative imports and the repository root. Tests live in [`tests/`](tests) (6 specs, 14 cases) with the shared decorator preset in [`vitest.shared.ts`](vitest.shared.ts).

## 中文

见 [README.md](README.md)。

## License

MIT
