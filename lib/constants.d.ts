/**
 * Constants shared by the Hoarding-Calico Host and client halves.
 *
 * @module @trisetide/hoarding-calico/constants
 */
import type { Channel } from './types.ts';
/** Stable plugin id used by DaybreakSentinel sources and credential scopes. */
export declare const PLUGIN_ID = "hoarding-calico";
/** Stable DaybreakSentinel source name. */
export declare const SOURCE = "hoarding-calico";
/** Credential scope segment. */
export declare const CREDENTIAL_SCOPE = "hoarding-calico";
/** State document version. */
export declare const STATE_VERSION = 1;
/** The three managed event kinds. */
export declare const KIND_FEISHU = "hoarding-calico.feishu.message";
export declare const KIND_KOOK = "hoarding-calico.kook.message";
export declare const KIND_QQ = "hoarding-calico.qq.message";
/** One managed event kind description. */
export interface KindDefinition {
    readonly kind: string;
    readonly channel: Channel;
    readonly nameZh: string;
    readonly description: string;
}
/** Managed kinds in registration order. */
export declare const KIND_DEFINITIONS: readonly KindDefinition[];
/** Map a channel to its managed kind. */
export declare function kindOf(channel: Channel): string;
/** Reply tool id. */
export declare const REPLY_TOOL = "channel_reply";
/** Reply tool Chinese display name. */
export declare const REPLY_TOOL_NAME_ZH = "\u56DE\u590D IM \u6D88\u606F";
/** Default inbound retention in the pending queue. */
export declare const DEFAULT_PENDING_TTL_MS: number;
/** Default batch window in standalone mode. */
export declare const DEFAULT_BATCH_MS = 1000;
/** Default total wait ceiling for a standalone batch. */
export declare const DEFAULT_MAX_WAIT_MS = 5000;
/** Maximum accepted body bytes of one event. */
export declare const MAX_EVENT_BYTES = 65536;
/** Maximum text characters accepted from a platform. */
export declare const MAX_TEXT_CHARS = 16384;
/** Maximum images admitted from one message. */
export declare const MAX_IMAGES_PER_MESSAGE = 4;
/** Default per-account reconnect cap. */
export declare const MAX_RECONNECT_DELAY_MS = 30000;
/** Default pending queue cap. */
export declare const DEFAULT_MAX_PENDING = 200;
/** Default delivery queue cap. */
export declare const DEFAULT_MAX_DELIVERIES = 500;
/** Default dedupe cap. */
export declare const DEFAULT_MAX_DEDUPE = 2000;
/** Default recent inbound cap. */
export declare const DEFAULT_MAX_RECENT_INBOUND = 500;
/** Default recent conversation cap. */
export declare const DEFAULT_MAX_RECENT_CONVERSATIONS = 100;
/** Reply target TTL. */
export declare const REPLY_TARGET_TTL_MS: number;
//# sourceMappingURL=constants.d.ts.map