# @elysium/hoarding-calico

**Identity:** Elysium/Hoarding-Calico · 掠集之兽

> **Suite note**: This plugin is part of the [Elysium-Harness](https://github.com/TriSeTide/Elysium-Harness) (ElyH) suite. It works best in the parent repository [TriSeTide/Elysium-Harness](https://github.com/TriSeTide/Elysium-Harness) together with the full set of ElyH plugins.

Brings Feishu, KOOK, and QQ(NapCat) inbound messages into DSH/ElyH with one inbound
pipeline, one `channel_reply` tool, one Settings page, and two delivery modes
(standalone and managed).

## Overview

- **Three channels, one pipeline**: Feishu long connection, KOOK Gateway, and
  NapCat OneBot WebSocket normalize into the same inbound event, so the model sees
  one consistent format.
- **One reply tool**: every channel replies through `channel_reply`; copy the
  `[reply target]` JSON from the inbound message into `target`.
- **Standalone or managed**: managed registers three subscribable DaybreakSentinel
  kinds; standalone owns subscriptions, batching, and pending deliveries. Without
  DaybreakSentinel the plugin stays standalone.
- **Secrets stay out of disk and UI**: account secrets live only in
  `ctx.credentials`; the state file and the client view never contain them.
- **Self-service settings page**: accounts, status, credentials, subscriptions, and
  NapCat discovery/QR login/one-click setup live under Settings → Message inbound,
  with Feishu / KOOK / QQ setup guides.

## Requirements

| Item | Requirement |
|---|---|
| DSH | `>=0.2.2-rc.5 <0.3.0` |
| Node.js | `>=24.9.0` |
| Required services | `attachments`, `credentials` |
| Optional services | `daybreakSentinel` (managed), `sessionController` / `sessionQuery` (standalone delivery and session picker), `relentlessSword` (Chinese tool name) |
| Optional plugins | `@elysium/daybreak-sentinel`, `@elysium/relentless-sword` |

## Install

```sh
# after an npm release
dsh plugin --profile <profile> add @elysium/hoarding-calico@0.1.0

# straight from GitHub (the committed lib/ artifact)
dsh plugin --profile <profile> add github:TriSeTide/dsh-hoarding-calico

# development: build and bundle this repository, then link the absolute path
dsh plugin --profile <profile> add link:/absolute/path/to/dsh-hoarding-calico
```

`dsh plugin add` writes the profile dependency and the `dsh.profile.bundles` row.
Remove with `dsh plugin --profile <profile> remove @elysium/hoarding-calico`.
Because [`lib/`](lib) is committed, GitHub and link installs need no build step.

## Configuration

[`cordis.patch.yml`](cordis.patch.yml) mounts one bundle row (Host service + Web page):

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
| `replyApproval` | `true` | Ask before sending; the shipped patch sets `false` |

## Usage

**Settings → Message inbound** (slot `settings.section`, id `hoarding-calico`,
order 30) has six tabs: Overview, Feishu, KOOK, QQ, Subscriptions, Setup guide.
The Subscriptions tab is hidden in managed mode.

1. **Add an account** in the channel tab and save.
   - Feishu: `App ID`, `API base URL`; `App Secret` goes to credentials.
   - KOOK: `Bot Token` (credentials), `API base URL`, KMarkdown, quote-reply.
   - QQ: connection mode (`reverse` = NapCat dials this plugin, `direct` = this plugin
     dials NapCat), `host`, `port`, `QQ number`, `NapCat WebUI URL`, OneBot
     `access token`, `WebUI token`.
2. **Test the connection**, then send a private/group message to confirm inbound.
3. **QQ helpers**: discover local NapCat → use it; or scan the QR to log in; or
   one-click adopt, which writes the `elyh-hoarding-calico` OneBot client. Reverse
   listens on `127.0.0.1:8098` by default.
4. **Standalone subscriptions**: pick channel, account (or all), scope (all /
   private / group / specific conversation ids), and a target DSH session. Messages
   arrive as user input and may trigger a turn; each message is delivered once and
   consecutive messages batch within `batchMs`/`maxWaitMs`.
5. **Managed mode**: enable `@elysium/daybreak-sentinel`, put the target session in
   an ElyH session group, then switch the top-level toggle. Three kinds register;
   subscribe to them on the DaybreakSentinel Events page.
6. **Mode switches** are refused while deliveries are pending; if DaybreakSentinel
   disappears, managed pauses and you switch back manually.

### Model-side reply

Inbound content starts with a copyable source line and reply target:

```text
[source] Feishu · account feishu-work · conversation feishu:chat:oc_xxx · message om_xxx · sender 张三
[reply target] {"channel":"feishu","account":"feishu-work","conversation":"feishu:chat:oc_xxx","messageId":"om_xxx"}
...
```

Call `channel_reply` once with that `target` and the `content` to send. Omitting
`messageId` uses the latest inbound message for that account/conversation. The
result is `{ ok, messageId?, error? }`.

### Managed kinds

`hoarding-calico.feishu.message`, `hoarding-calico.kook.message`,
`hoarding-calico.qq.message` — Feishu message, KOOK message, QQ message.

## Data and permissions

- **State**: `<stateDir>/hoarding-calico-state.json` (version 1) holds public
  account config, subscriptions, cursors, pending/delivery queues, dedupe map,
  recent inbound/conversations, and last errors. Writes are serialized and atomic;
  no secret is stored there.
- **Credentials**: key `hoarding-calico/<accountId>`, record kind `grant`, payload
  `{ appSecret?, botToken?, accessToken?, webuiToken? }`. Only a `configured`
  boolean reaches the client; an empty field keeps the stored secret.
- **Approval**: `channel_reply` asks through `tools/pre-execute` by default
  ("Send this reply to the external channel?"); `replyApproval: false` disables it.
- **Platform permissions**:
  - Feishu: custom app with bot capability, `im:message.p2p_msg:readonly`,
    `im:message.group_at_msg:readonly` (plus `im:message.group_msg` for all group
    messages), `im:resource`; long-connection subscription to
    `im.message.receive_v1`; publish an app version.
  - KOOK: Bot Token, view-channel and send-message permissions; Gateway
    long connection, no public callback.
  - QQ/NapCat: local NapCat plus OneBot WebSocket; WebUI token only for QR login and
    one-click setup.
- **Limits**: 65,536 bytes per event, 16,384 characters per text, 4 images per
  message; oversize input is rejected and recorded, never silently truncated.

## Development

```sh
pnpm install
pnpm run typecheck
pnpm test
pnpm run build    # tsc: Host artifacts into lib/
pnpm run bundle   # tsdown: browser lib/client.js via the vendored preset in build/
```

[`build/tsdown.client.ts`](build/tsdown.client.ts) is a vendored copy of the DSH
client preset and its dependencies, adjusted only for relative imports and the
repository root. Tests live in [`tests/`](tests) (6 specs, 14 cases) with the shared
decorator preset in [`vitest.shared.ts`](vitest.shared.ts).

## 中文

见 [README.md](README.md)。

## License

MIT
