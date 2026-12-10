/**
 * Host entry of @trisetide/hoarding-calico.
 *
 * Mounts the Hoarding-Calico service, registers the single channel_reply tool, and
 * supplies its Chinese display name to the optional tool face.
 *
 * @module @trisetide/hoarding-calico
 */
import z from '@deepseek-ai/schemastery';
import { HoardingCalico, resolveConfig } from "./service.js";
import { registerChannelReplyTool } from "./reply.js";
import { REPLY_TOOL_NAME_ZH } from "./constants.js";
/** Cordis plugin name. */
export const name = 'hoarding-calico';
/** Prerequisite services of the Host row. */
export const inject = ['attachments', 'credentials'];
/** The manager this standalone-capable source declares. */
export const managedBy = 'daybreakSentinel';
/** Validation and defaults for {@link Config}. */
export const Config = z.object({
    stateDir: z.string().required(),
    batchMs: z.number().default(1_000),
    maxWaitMs: z.number().default(5_000),
    maxPending: z.number().default(200),
    maxRecentInbound: z.number().default(500),
    maxDeliveries: z.number().default(500),
    replyApproval: z.boolean().default(true),
});
/**
 * Mount the Host service and its reply tool.
 * @param ctx - Host context carrying attachments and credentials.
 * @param config - state directory and queue bounds.
 */
export async function apply(ctx, config) {
    const service = new HoardingCalico(ctx, resolveConfig(config));
    registerChannelReplyTool(ctx, service, config.replyApproval ?? true);
    registerToolNames(ctx);
    ctx.effect(() => () => service.dispose(), 'hoarding-calico: service lifetime');
    await service.ready;
}
/** Supply the Chinese tool name to the optional tool face. */
function registerToolNames(ctx) {
    ctx.inject(['relentlessSword'], (scope) => {
        const relentlessSword = scope.get('relentlessSword');
        if (relentlessSword === undefined)
            return;
        scope.effect(() => relentlessSword.registerToolName('channel_reply', REPLY_TOOL_NAME_ZH), 'hoarding-calico: reply tool name');
    });
}
//# sourceMappingURL=index.js.map