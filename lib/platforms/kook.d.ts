/**
 * KOOK Gateway adapter and text sender.
 *
 * @module @trisetide/hoarding-calico/platforms/kook
 */
import type { AccountStatus, AttachmentSource, ReplyTarget } from '../types.ts';
import type { AdapterOptions, DownloadedImage, PlatformAdapter } from './base.ts';
/** One KOOK gateway connection. */
export declare class KookAdapter implements PlatformAdapter {
    private readonly options;
    private readonly fetchImpl;
    private socket;
    private readonly lifetime;
    private current;
    private heartbeat;
    private reconnect;
    private awaitingPong;
    private stopped;
    private selfId;
    private sn;
    private chain;
    private reconnectDelay;
    /**
     * @param options - account, secrets, callbacks, and logger.
     * @param fetchImpl - HTTP implementation for tests.
     */
    constructor(options: AdapterOptions, fetchImpl?: typeof fetch);
    /** Current status. */
    status(): AccountStatus;
    private account;
    private setStatus;
    /** Open the gateway and keep reconnecting. */
    start(): Promise<void>;
    /** Close the socket and stop reconnecting. */
    stop(): Promise<void>;
    private connect;
    private armHeartbeat;
    private clearHeartbeat;
    private scheduleReconnect;
    private handleEvent;
    private identity;
    private gatewayUrl;
    private request;
    /** Download one KOOK image. */
    download(source: AttachmentSource): Promise<DownloadedImage>;
    /** Send one text reply. */
    sendText(target: ReplyTarget, content: string, signal: AbortSignal): Promise<{
        messageId?: string;
    }>;
}
//# sourceMappingURL=kook.d.ts.map