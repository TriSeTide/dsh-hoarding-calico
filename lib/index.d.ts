/**
 * Host entry of @trisetide/hoarding-calico.
 *
 * Mounts the Hoarding-Calico service, registers the single channel_reply tool, and
 * supplies its Chinese display name to the optional tool face.
 *
 * @module @trisetide/hoarding-calico
 */
import type { Context } from '@deepseek-ai/cordis';
import z from '@deepseek-ai/schemastery';
/** Cordis plugin name. */
export declare const name = "hoarding-calico";
/** Prerequisite services of the Host row. */
export declare const inject: string[];
/** The manager this standalone-capable source declares. */
export declare const managedBy = "daybreakSentinel";
/** Host configuration. */
export interface Config {
    /** Absolute directory holding hoarding-calico-state.json. */
    stateDir: string;
    /** Standalone batch quiet window in milliseconds. */
    batchMs?: number;
    /** Standalone batch total wait ceiling in milliseconds. */
    maxWaitMs?: number;
    /** Pending inbound cap. */
    maxPending?: number;
    /** Recent inbound reply-target cap. */
    maxRecentInbound?: number;
    /** Pending delivery cap. */
    maxDeliveries?: number;
    /** Ask before sending a channel reply. Defaults to true. */
    replyApproval?: boolean;
}
/** Validation and defaults for {@link Config}. */
export declare const Config: z<Config>;
/**
 * Mount the Host service and its reply tool.
 * @param ctx - Host context carrying attachments and credentials.
 * @param config - state directory and queue bounds.
 */
export declare function apply(ctx: Context, config: Config): Promise<void>;
//# sourceMappingURL=index.d.ts.map