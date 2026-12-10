/**
 * Feishu long-connection adapter and text sender.
 *
 * @module @trisetide/hoarding-calico/platforms/feishu
 */
import type { AccountStatus, AttachmentSource, ReplyTarget } from '../types.ts';
import type { AdapterOptions, DownloadedImage, PlatformAdapter } from './base.ts';
/** One Feishu app connection. */
export declare class FeishuAdapter implements PlatformAdapter {
    private readonly options;
    private readonly fetchImpl;
    private socket;
    private current;
    private readonly lifetime;
    private selfOpenId;
    private token;
    private tokenUntil;
    /**
     * @param options - account, secrets, callbacks, and logger.
     * @param fetchImpl - HTTP implementation for tests.
     */
    constructor(options: AdapterOptions, fetchImpl?: typeof fetch);
    /** Current status. */
    status(): AccountStatus;
    private account;
    private setStatus;
    /** Open the long connection. */
    start(): Promise<void>;
    /** Close the long connection. */
    stop(): Promise<void>;
    private onEvent;
    private identity;
    private accessToken;
    private request;
    /** Download one Feishu image source. */
    download(source: AttachmentSource): Promise<DownloadedImage>;
    private downloadImage;
    /** Send one text reply. */
    sendText(target: ReplyTarget, content: string, signal: AbortSignal): Promise<{
        messageId?: string;
    }>;
}
//# sourceMappingURL=feishu.d.ts.map