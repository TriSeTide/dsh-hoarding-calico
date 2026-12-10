/**
 * NapCat OneBot v11 WebSocket adapter and text sender.
 *
 * @module @trisetide/hoarding-calico/platforms/qq
 */
import type { AccountStatus, AttachmentSource, ReplyTarget } from '../types.ts';
import type { AdapterOptions, DownloadedImage, PlatformAdapter } from './base.ts';
/** One NapCat connection, either reverse-listening or direct-dialing. */
export declare class QqAdapter implements PlatformAdapter {
    private readonly options;
    private server;
    private socket;
    private readonly lifetime;
    private current;
    private pending;
    private stopped;
    private reconnect;
    private reconnectDelay;
    private selfId;
    /**
     * @param options - account, secrets, callbacks, and logger.
     */
    constructor(options: AdapterOptions);
    /** Current status. */
    status(): AccountStatus;
    private account;
    private setStatus;
    /** Start listening or dialing. */
    start(): Promise<void>;
    private startReverse;
    private startDirect;
    private authorized;
    private accept;
    /** Stop the server or socket. */
    stop(): Promise<void>;
    private scheduleReconnect;
    private rejectPending;
    private handleFrame;
    private handleMessage;
    private call;
    /** Download one NapCat image. */
    download(source: AttachmentSource): Promise<DownloadedImage>;
    /** Send one text reply. */
    sendText(target: ReplyTarget, content: string, signal: AbortSignal): Promise<{
        messageId?: string;
    }>;
}
//# sourceMappingURL=qq.d.ts.map