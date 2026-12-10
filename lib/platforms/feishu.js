/**
 * Feishu long-connection adapter and text sender.
 *
 * @module @trisetide/hoarding-calico/platforms/feishu
 */
import { createRequire } from 'node:module';
import { IMAGE_MAX_BYTES, statusOf } from "./base.js";
import { HoardingCalicoError } from "../errors.js";
import { clampText } from "../inbound.js";
import { MAX_TEXT_CHARS } from "../constants.js";
const require = createRequire(import.meta.url);
function loadLark() {
    return require('@larksuiteoapi/node-sdk');
}
function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function str(value) {
    return typeof value === 'string' ? value : '';
}
function record(value) {
    return isRecord(value) ? value : {};
}
function parseJson(value) {
    if (typeof value !== 'string' || value.trim() === '')
        return {};
    try {
        return record(JSON.parse(value));
    }
    catch {
        return {};
    }
}
/** One Feishu app connection. */
export class FeishuAdapter {
    options;
    fetchImpl;
    socket;
    current;
    lifetime = new AbortController();
    selfOpenId = '';
    token = '';
    tokenUntil = 0;
    /**
     * @param options - account, secrets, callbacks, and logger.
     * @param fetchImpl - HTTP implementation for tests.
     */
    constructor(options, fetchImpl = fetch) {
        this.options = options;
        this.fetchImpl = fetchImpl;
        this.current = statusOf('connecting', undefined, undefined);
    }
    /** Current status. */
    status() {
        return this.current;
    }
    account() {
        return this.options.account;
    }
    setStatus(phase, detail, extra = {}) {
        this.current = statusOf(phase, detail, this.current, extra);
        this.options.callbacks.onStatus(this.current);
    }
    /** Open the long connection. */
    async start() {
        if (this.options.secrets.appSecret === undefined || this.options.secrets.appSecret === '') {
            this.setStatus('needs-credentials', '缺少飞书 App Secret');
            return;
        }
        this.setStatus('connecting');
        try {
            try {
                const identity = await this.identity();
                this.selfOpenId = identity.openId;
                this.setStatus('connecting', undefined, { selfId: identity.openId });
            }
            catch (identityError) {
                // Bot-info lookup needs tenant_access_token. Some Feishu accounts are
                // policy-restricted for OpenAPI while their long connection still works,
                // so keep the inbound event channel available and surface a degraded
                // status instead of refusing to connect.
                this.options.logger.warn('飞书身份解析失败，继续尝试长连接', identityError);
                this.setStatus('connecting', '飞书身份接口不可用，仅尝试接收消息');
            }
            const lark = loadLark();
            await new Promise((resolve, reject) => {
                let settled = false;
                const finish = (error) => {
                    if (settled)
                        return;
                    settled = true;
                    if (error === undefined)
                        resolve();
                    else
                        reject(error);
                };
                const timer = setTimeout(() => finish(new Error('等待飞书长连接超时')), 20_000);
                const socket = new lark.WSClient({
                    appId: this.account().config.appId,
                    appSecret: this.options.secrets.appSecret,
                    domain: this.account().config.apiBaseUrl,
                    loggerLevel: lark.LoggerLevel.warn,
                    autoReconnect: true,
                    source: 'elysia-hoarding-calico',
                    onReady: () => {
                        clearTimeout(timer);
                        this.socket = socket;
                        this.setStatus('connected', undefined, { selfId: this.selfOpenId });
                        finish();
                    },
                    onError: (error) => {
                        clearTimeout(timer);
                        if (this.socket === undefined)
                            finish(error);
                        this.setStatus('error', `飞书长连接错误: ${error.message}`);
                    },
                });
                const dispatcher = new lark.EventDispatcher({}).register({
                    'im.message.receive_v1': async (data) => {
                        await this.onEvent(data);
                    },
                });
                void socket.start({ eventDispatcher: dispatcher }).catch((error) => {
                    clearTimeout(timer);
                    finish(error instanceof Error ? error : new Error(String(error)));
                });
            });
        }
        catch (error) {
            this.setStatus('error', error instanceof Error ? error.message : String(error));
        }
    }
    /** Close the long connection. */
    async stop() {
        this.lifetime.abort();
        this.socket?.close({ force: true });
        this.socket = undefined;
        this.setStatus('disabled');
    }
    async onEvent(data) {
        const event = record(data);
        const message = record(event['message']);
        const sender = record(event['sender']);
        const senderId = record(sender['sender_id']);
        const senderType = str(sender['sender_type']);
        const messageId = str(message['message_id']);
        const chatId = str(message['chat_id']);
        const chatType = str(message['chat_type']);
        const messageType = str(message['message_type']);
        const openId = str(senderId['open_id']);
        if (messageId === '' || chatId === '')
            return;
        if (senderType === 'app' || (this.selfOpenId !== '' && openId === this.selfOpenId))
            return;
        const content = parseJson(message['content']);
        const text = messageType === 'text' ? str(content['text']).trim() : '';
        const attachments = [];
        if (messageType === 'image' && str(content['image_key']) !== '') {
            attachments.push({ kind: 'feishu-image', messageId, imageKey: str(content['image_key']) });
        }
        if (text === '' && attachments.length === 0)
            return;
        const mentions = Array.isArray(message['mentions'])
            ? message['mentions'].map((value) => {
                const mention = record(value);
                const id = record(mention['id']);
                return { id: str(id['open_id']) || str(id['user_id']), ...(str(mention['name']) === '' ? {} : { name: str(mention['name']) }) };
            }).filter(value => value.id !== '')
            : undefined;
        const conversation = chatType === 'p2p'
            ? { id: `feishu:private:${openId}`, type: 'private' }
            : { id: `feishu:chat:${chatId}`, type: 'group' };
        const meta = {
            id: messageId,
            senderId: openId,
            senderName: str(sender['sender_name']) || openId,
            createdAt: Number(message['create_time'] ?? Date.now()) || Date.now(),
            ...(str(message['parent_id']) === '' ? {} : { replyTo: str(message['parent_id']) }),
            ...(mentions === undefined || mentions.length === 0 ? {} : { mentions }),
        };
        const inbound = {
            accountId: this.options.account.id,
            channel: 'feishu',
            conversation,
            message: meta,
            text: clampText(text, MAX_TEXT_CHARS),
            attachments,
        };
        this.current = statusOf('connected', undefined, this.current, { lastInboundAt: Date.now(), selfId: this.selfOpenId });
        this.options.callbacks.onStatus(this.current);
        this.options.callbacks.onInbound(inbound);
    }
    async identity() {
        const data = await this.request('GET', '/open-apis/bot/v3/info');
        const nested = record(data['data']);
        const bot = record(data['bot'] ?? nested['bot']);
        return { name: str(bot['app_name']), openId: str(bot['open_id']) };
    }
    async accessToken() {
        if (this.token !== '' && Date.now() < this.tokenUntil)
            return this.token;
        const data = await this.request('POST', '/open-apis/auth/v3/tenant_access_token/internal', {
            app_id: this.account().config.appId,
            app_secret: this.options.secrets.appSecret ?? '',
        }, false);
        const token = str(data['tenant_access_token']);
        if (token === '')
            throw new HoardingCalicoError('PLATFORM_AUTH_FAILED', '飞书没有返回 tenant_access_token');
        const expire = Number(data['expire'] ?? 7200);
        this.token = token;
        this.tokenUntil = Date.now() + Math.max(60, (Number.isFinite(expire) ? expire : 7200) - 300) * 1000;
        return token;
    }
    async request(method, path, body, auth = true) {
        const headers = { 'content-type': 'application/json; charset=utf-8' };
        if (auth)
            headers['authorization'] = `Bearer ${await this.accessToken()}`;
        const response = await this.fetchImpl(`${this.account().config.apiBaseUrl}${path}`, {
            method,
            headers,
            ...(body === undefined ? {} : { body: JSON.stringify(body) }),
            signal: AbortSignal.any([this.lifetime.signal, AbortSignal.timeout(20_000)]),
        });
        const payload = await response.json();
        const data = record(payload);
        const code = Number(data['code'] ?? 0);
        if (!response.ok || code !== 0) {
            throw new HoardingCalicoError('PLATFORM_AUTH_FAILED', `飞书接口失败: ${String(code)} ${str(data['msg'])}`.trim());
        }
        return data;
    }
    /** Download one Feishu image source. */
    async download(source) {
        if (source.kind !== 'feishu-image')
            throw new HoardingCalicoError('ATTACHMENT_FAILED', '不是飞书图片');
        return await this.downloadImage(source.messageId, source.imageKey);
    }
    async downloadImage(messageId, imageKey) {
        const token = await this.accessToken();
        const url = `${this.account().config.apiBaseUrl}/open-apis/im/v1/messages/${encodeURIComponent(messageId)}/resources/${encodeURIComponent(imageKey)}?type=image`;
        const response = await this.fetchImpl(url, {
            headers: { authorization: `Bearer ${token}` },
            signal: AbortSignal.any([this.lifetime.signal, AbortSignal.timeout(30_000)]),
        });
        if (!response.ok)
            throw new HoardingCalicoError('ATTACHMENT_FAILED', `飞书图片下载失败: HTTP ${String(response.status)}`);
        const contentType = response.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase();
        if (contentType !== 'image/png' && contentType !== 'image/jpeg' && contentType !== 'image/webp' && contentType !== 'image/gif') {
            throw new HoardingCalicoError('ATTACHMENT_FAILED', `飞书图片类型不受支持: ${contentType ?? '未声明'}`);
        }
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (bytes.byteLength === 0 || bytes.byteLength > IMAGE_MAX_BYTES) {
            throw new HoardingCalicoError('ATTACHMENT_FAILED', '飞书图片为空或超过大小上限');
        }
        return { mediaType: contentType, data: Buffer.from(bytes).toString('base64'), bytes: bytes.byteLength };
    }
    /** Send one text reply. */
    async sendText(target, content, signal) {
        const conversation = target.conversation;
        const body = { msg_type: 'text', content: JSON.stringify({ text: content }) };
        let data;
        if (target.messageId !== undefined && target.messageId !== '') {
            data = await this.request('POST', `/open-apis/im/v1/messages/${encodeURIComponent(target.messageId)}/reply`, body);
        }
        else if (conversation.startsWith('feishu:chat:')) {
            data = await this.request('POST', '/open-apis/im/v1/messages?receive_id_type=chat_id', {
                receive_id: conversation.slice('feishu:chat:'.length),
                ...body,
            });
        }
        else if (conversation.startsWith('feishu:private:')) {
            data = await this.request('POST', '/open-apis/im/v1/messages?receive_id_type=open_id', {
                receive_id: conversation.slice('feishu:private:'.length),
                ...body,
            });
        }
        else {
            throw new HoardingCalicoError('REPLY_TARGET_UNKNOWN', `无法识别的飞书会话: ${conversation}`);
        }
        signal.throwIfAborted();
        const nested = record(data['data']);
        const messageId = str(nested['message_id']);
        return messageId === '' ? {} : { messageId };
    }
}
//# sourceMappingURL=feishu.js.map