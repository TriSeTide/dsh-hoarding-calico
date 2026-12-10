/**
 * Shared platform-adapter contracts and bounded image download.
 *
 * @module @trisetide/hoarding-calico/platforms/base
 */
import type { ChannelAccount } from '../types.ts';
import type { HoardingCalicoSecrets } from '../credentials.ts';
import type { Channel, ConversationRef, MessageMeta, AttachmentSource, AccountStatus, ReplyTarget } from '../types.ts';
/** Minimal logger face used by adapters; Host logger implements it. */
export interface LoggerLike {
    info(...args: unknown[]): void;
    warn(...args: unknown[]): void;
    error(...args: unknown[]): void;
}
/** One normalized platform message before persistence. */
export interface RawInbound {
    readonly accountId: string;
    readonly channel: Channel;
    readonly conversation: ConversationRef;
    readonly message: MessageMeta;
    readonly text: string;
    readonly attachments: readonly AttachmentSource[];
}
/** Callbacks an adapter uses to report accepted messages and status changes. */
export interface AdapterCallbacks {
    readonly onInbound: (message: RawInbound) => void;
    readonly onStatus: (status: AccountStatus) => void;
}
/** One running platform connection. */
export interface PlatformAdapter {
    /** Current status snapshot. */
    status(): AccountStatus;
    /** Start connecting; resolves when the initial attempt settles. */
    start(): Promise<void>;
    /** Close every socket, timer, and listener. */
    stop(): Promise<void>;
    /** Send one text reply. */
    sendText(target: ReplyTarget, content: string, signal: AbortSignal): Promise<{
        messageId?: string;
    }>;
    /** Download one platform image source for attachment admission. */
    download(source: AttachmentSource): Promise<DownloadedImage>;
}
/** Everything an adapter needs at construction. */
export interface AdapterOptions {
    readonly account: ChannelAccount;
    readonly secrets: HoardingCalicoSecrets;
    readonly callbacks: AdapterCallbacks;
    readonly logger: LoggerLike;
}
/** One downloaded image ready for attachment admission. */
export interface DownloadedImage {
    readonly mediaType: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';
    readonly data: string;
    readonly bytes: number;
}
/** Image byte ceiling used by all platform downloads. */
export declare const IMAGE_MAX_BYTES: number;
/** Download one image URL with protocol and type checks. */
export declare function downloadImage(url: string, maxBytes: number, signal: AbortSignal, allowHttp?: boolean): Promise<DownloadedImage>;
/** Make one status snapshot. */
export declare function statusOf(phase: AccountStatus['phase'], detail: string | undefined, previous: AccountStatus | undefined, extra?: Partial<Pick<AccountStatus, 'lastInboundAt' | 'selfId' | 'qqLogin'>>): AccountStatus;
/** Sleep with cancellation. */
export declare function sleep(ms: number, signal: AbortSignal): Promise<void>;
//# sourceMappingURL=base.d.ts.map