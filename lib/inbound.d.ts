/**
 * Inbound normalization helpers.
 *
 * The model-visible text always starts with the source line and a copyable
 * reply-target JSON object. The rest of the pipeline adds admitted image
 * blocks after this text.
 *
 * @module @trisetide/hoarding-calico/inbound
 */
import type { AdmittedPromptContentPart } from '@deepseek-ai/dsh-attachment';
import type { ContentBlock } from '@deepseek-ai/dsh-llm';
import type { Channel, InboundRecord, ReplyTarget } from './types.ts';
/** Display name of one channel. */
export declare function channelLabel(channel: Channel): string;
/** Reply target copied from one inbound record. */
export declare function replyTargetOf(record: InboundRecord): ReplyTarget;
/** One-line summary; never contains message body. */
export declare function messageSummary(record: InboundRecord): string;
/** Model-visible source header and reply-object line. */
export declare function formatInboundText(record: InboundRecord): string;
/** Build the final content blocks from admitted text and images. */
export declare function buildInboundContent(record: InboundRecord, admitted: readonly AdmittedPromptContentPart[]): ContentBlock[];
/** Text-only content for managed publication when an image could not be admitted. */
export declare function textOnlyContent(record: InboundRecord, note?: string): ContentBlock[];
/** Clamp one platform text to the configured character ceiling. */
export declare function clampText(value: string, maxChars: number): string;
//# sourceMappingURL=inbound.d.ts.map