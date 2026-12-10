/**
 * NapCat OneBot v11 WebSocket adapter and text sender.
 *
 * @module @trisetide/hoarding-calico/platforms/qq
 */
import { WebSocket, WebSocketServer } from 'ws';
import { downloadImage, statusOf } from "./base.js";
import { HoardingCalicoError } from "../errors.js";
import { MAX_TEXT_CHARS } from "../constants.js";
import { clampText } from "../inbound.js";
function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function str(value) {
    return typeof value === 'string' ? value : typeof value === 'number' ? String(value) : '';
}
function record(value) {
    return isRecord(value) ? value : {};
}
function segments(value) {
    if (!Array.isArray(value))
        return [];
    return value.filter(isRecord);
}
/** One NapCat connection, either reverse-listening or direct-dialing. */
export class QqAdapter {
    options;
    server;
    socket;
    lifetime = new AbortController();
    current;
    pending = new Map();
    stopped = false;
    reconnect;
    reconnectDelay = 1_000;
    selfId = '';
    /**
     * @param options - account, secrets, callbacks, and logger.
     */
    constructor(options) {
        this.options = options;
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
    /** Start listening or dialing. */
    async start() {
        this.stopped = false;
        this.setStatus('connecting');
        try {
            if (this.account().config.mode === 'reverse')
                await this.startReverse();
            else
                await this.startDirect();
        }
        catch (error) {
            this.setStatus('error', error instanceof Error ? error.message : String(error));
            this.scheduleReconnect();
        }
    }
    async startReverse() {
        if (this.server !== undefined) {
            this.setStatus('connecting', `等待 NapCat 连接 ${this.account().config.host}:${String(this.account().config.port)}`);
            return;
        }
        const { host, port } = this.account().config;
        await new Promise((resolve, reject) => {
            const server = new WebSocketServer({ host, port });
            const timer = setTimeout(() => {
                server.close();
                reject(new Error('等待 NapCat 反向连接超时'));
            }, 15_000);
            server.once('listening', () => {
                clearTimeout(timer);
                this.server = server;
                this.setStatus('connecting', `等待 NapCat 连接 ${host}:${String(port)}`);
                resolve();
            });
            server.on('connection', (socket, request) => {
                if (!this.authorized(request.headers.authorization, request.url)) {
                    socket.close(1008, 'unauthorized');
                    return;
                }
                this.accept(socket);
            });
            server.on('error', (error) => {
                clearTimeout(timer);
                reject(error);
            });
        });
    }
    async startDirect() {
        const { host, port } = this.account().config;
        const url = host.includes('://') ? host : `ws://${host}:${String(port)}`;
        const socket = new WebSocket(url, {
            headers: this.options.secrets.accessToken === undefined
                ? {}
                : { authorization: `Bearer ${this.options.secrets.accessToken}` },
        });
        await new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                socket.close();
                reject(new Error('等待 NapCat WebSocket 连接超时'));
            }, 15_000);
            socket.once('open', () => {
                clearTimeout(timer);
                this.accept(socket);
                resolve();
            });
            socket.once('error', (error) => {
                clearTimeout(timer);
                reject(error);
            });
        });
    }
    authorized(header, url) {
        const expected = this.options.secrets.accessToken;
        if (expected === undefined || expected === '')
            return true;
        if (header === `Bearer ${expected}`)
            return true;
        if (url !== undefined) {
            try {
                const parsed = new URL(url, 'http://localhost');
                return parsed.searchParams.get('access_token') === expected;
            }
            catch {
                return false;
            }
        }
        return false;
    }
    accept(socket) {
        this.socket?.close(1000, 'replaced');
        this.socket = socket;
        this.reconnectDelay = 1_000;
        this.setStatus('connected');
        socket.on('message', (data) => {
            let frame;
            try {
                frame = JSON.parse(data.toString());
            }
            catch {
                return;
            }
            this.handleFrame(record(frame));
        });
        socket.on('close', () => {
            if (this.socket !== socket)
                return;
            this.socket = undefined;
            this.rejectPending('NapCat 连接已断开');
            if (!this.stopped) {
                if (this.account().config.mode === 'reverse') {
                    this.setStatus('connecting', 'NapCat 已断开，等待重新连接');
                }
                else {
                    this.setStatus('connecting', 'NapCat 连接已断开，正在重连');
                    this.scheduleReconnect();
                }
            }
        });
        socket.on('error', (error) => {
            this.options.logger.error('NapCat WebSocket 错误', error.message);
        });
        socket.send(JSON.stringify({ action: 'get_login_info', params: {}, echo: 'hoarding-calico-login-info' }));
    }
    /** Stop the server or socket. */
    async stop() {
        this.stopped = true;
        this.lifetime.abort();
        if (this.reconnect !== undefined)
            clearTimeout(this.reconnect);
        this.reconnect = undefined;
        this.rejectPending('NapCat 连接已停止');
        this.socket?.close(1000, 'stopped');
        this.socket = undefined;
        if (this.server !== undefined) {
            await new Promise((resolve) => { this.server?.close(() => resolve()); });
        }
        this.server = undefined;
        this.setStatus('disabled');
    }
    scheduleReconnect() {
        if (this.stopped || this.reconnect !== undefined)
            return;
        const delay = this.reconnectDelay;
        this.reconnectDelay = Math.min(30_000, this.reconnectDelay * 2);
        this.reconnect = setTimeout(() => {
            this.reconnect = undefined;
            if (this.stopped)
                return;
            void this.start().catch((error) => {
                this.setStatus('error', error instanceof Error ? error.message : String(error));
                this.scheduleReconnect();
            });
        }, delay);
    }
    rejectPending(reason) {
        for (const pending of this.pending.values()) {
            clearTimeout(pending.timer);
            pending.reject(new Error(reason));
        }
        this.pending.clear();
    }
    handleFrame(frame) {
        const echo = str(frame['echo']);
        if (echo !== '') {
            const pending = this.pending.get(echo);
            if (pending !== undefined) {
                this.pending.delete(echo);
                clearTimeout(pending.timer);
                pending.resolve(frame);
            }
            if (echo === 'hoarding-calico-login-info') {
                const data = record(frame['data']);
                const selfId = str(data['user_id']) || str(data['self_id']);
                if (selfId !== '') {
                    this.selfId = selfId;
                    this.setStatus('connected', undefined, { selfId });
                }
            }
            return;
        }
        if (str(frame['post_type']) !== 'message')
            return;
        this.handleMessage(frame);
    }
    handleMessage(frame) {
        const messageType = str(frame['message_type']);
        if (messageType !== 'private' && messageType !== 'group')
            return;
        const messageId = str(frame['message_id']);
        if (messageId === '')
            return;
        const selfId = str(frame['self_id']) || this.selfId;
        const sender = record(frame['sender']);
        const senderId = str(sender['user_id']) || str(frame['user_id']);
        if (senderId === '' || senderId === selfId)
            return;
        const parts = segments(frame['message']);
        let text = '';
        let replyTo;
        const attachments = [];
        for (const part of parts) {
            const type = str(part['type']);
            const data = record(part['data']);
            if (type === 'text')
                text += str(data['text']);
            else if (type === 'image') {
                const url = str(data['url']);
                if (url !== '')
                    attachments.push({ kind: 'qq-image', url });
            }
            else if (type === 'reply') {
                const id = str(data['id']);
                if (id !== '')
                    replyTo = id;
            }
        }
        text = text.trim();
        if (text === '' && attachments.length === 0)
            return;
        const conversation = messageType === 'group'
            ? { id: `qq:group:${str(frame['group_id'])}`, type: 'group' }
            : { id: `qq:private:${senderId}`, type: 'private' };
        const meta = {
            id: messageId,
            senderId,
            senderName: str(sender['card']) || str(sender['nickname']) || senderId,
            createdAt: Date.now(),
            ...(replyTo === undefined ? {} : { replyTo }),
        };
        const inbound = {
            accountId: this.options.account.id,
            channel: 'qq',
            conversation,
            message: meta,
            text: clampText(text, MAX_TEXT_CHARS),
            attachments,
        };
        this.current = statusOf('connected', undefined, this.current, { lastInboundAt: Date.now(), selfId });
        this.options.callbacks.onStatus(this.current);
        this.options.callbacks.onInbound(inbound);
    }
    call(action, params, signal) {
        const socket = this.socket;
        if (socket === undefined || socket.readyState !== WebSocket.OPEN) {
            return Promise.reject(new HoardingCalicoError('PLATFORM_CONNECT_FAILED', 'NapCat 未连接'));
        }
        const echo = `${action}-${String(Date.now())}-${String(Math.random()).slice(2)}`;
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                this.pending.delete(echo);
                reject(new HoardingCalicoError('REPLY_DELIVERY_UNKNOWN', 'NapCat 发送超时，投递状态未知'));
            }, 20_000);
            const onAbort = () => {
                clearTimeout(timer);
                this.pending.delete(echo);
                reject(new Error('aborted'));
            };
            signal.addEventListener('abort', onAbort, { once: true });
            this.pending.set(echo, {
                resolve: (value) => { signal.removeEventListener('abort', onAbort); resolve(value); },
                reject: (error) => { signal.removeEventListener('abort', onAbort); reject(error); },
                timer,
            });
            socket.send(JSON.stringify({ action, params, echo }));
        });
    }
    /** Download one NapCat image. */
    async download(source) {
        if (source.kind !== 'qq-image')
            throw new HoardingCalicoError('ATTACHMENT_FAILED', '不是 QQ 图片');
        return await downloadImage(source.url, 8 * 1024 * 1024, this.lifetime.signal, true);
    }
    /** Send one text reply. */
    async sendText(target, content, signal) {
        const privateConversation = target.conversation.startsWith('qq:private:');
        const groupConversation = target.conversation.startsWith('qq:group:');
        if (!privateConversation && !groupConversation) {
            throw new HoardingCalicoError('REPLY_TARGET_UNKNOWN', `无法识别的 QQ 会话: ${target.conversation}`);
        }
        const message = [];
        if (target.messageId !== undefined && target.messageId !== '') {
            message.push({ type: 'reply', data: { id: target.messageId } });
        }
        message.push({ type: 'text', data: { text: content } });
        const action = privateConversation ? 'send_private_msg' : 'send_group_msg';
        const params = privateConversation
            ? { user_id: Number(target.conversation.slice('qq:private:'.length)), message }
            : { group_id: Number(target.conversation.slice('qq:group:'.length)), message };
        const response = await this.call(action, params, signal);
        const data = record(response['data']);
        const messageId = str(data['message_id']);
        return messageId === '' ? {} : { messageId };
    }
}
//# sourceMappingURL=qq.js.map