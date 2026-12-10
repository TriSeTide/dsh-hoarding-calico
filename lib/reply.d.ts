/**
 * The single unified channel_reply tool.
 *
 * @module @trisetide/hoarding-calico/reply
 */
import type { Context } from '@deepseek-ai/cordis';
import type { HoardingCalico } from './service.ts';
/** Build one channel_reply tool bound to the Host service. */
export declare function defineChannelReplyTool(service: HoardingCalico): import("@deepseek-ai/dsh-tools").ToolDefinition;
/** Register the reply tool with the tools service. */
export declare function registerChannelReplyTool(ctx: Context, service: HoardingCalico, requireApproval?: boolean): void;
//# sourceMappingURL=reply.d.ts.map