/**
 * Durable Hoarding-Calico state document.
 *
 * One JSON file under the plugin home. Writes are serialized and atomic. Secrets
 * are never accepted by this module; callers use `ctx.credentials` separately.
 *
 * @module @trisetide/hoarding-calico/state
 */
import type { ChannelAccount, HoardingCalicoState, InboundRecord, PendingDelivery, RecentConversation, RecentInbound, StandaloneSubscription } from './types.ts';
/** Limits applied to every persisted collection. */
export interface StoreLimits {
    readonly maxPending: number;
    readonly maxDeliveries: number;
    readonly maxDedupe: number;
    readonly maxRecentInbound: number;
    readonly maxRecentConversations: number;
}
/** Mutable draft used inside one serialized document mutation. */
interface MutableState {
    version: 1;
    mode: 'standalone' | 'managed';
    accounts: ChannelAccount[];
    subscriptions: StandaloneSubscription[];
    cursors: Record<string, unknown>;
    pending: InboundRecord[];
    deliveries: PendingDelivery[];
    dedupe: Record<string, number>;
    recentInbound: RecentInbound[];
    recentConversations: RecentConversation[];
    lastErrors: Record<string, string>;
}
/**
 * One serialized JSON document.
 */
export declare class HoardingCalicoStore {
    private readonly stateDir;
    private readonly limits;
    /** Resolves after the first disk read and directory creation. */
    readonly ready: Promise<void>;
    private document;
    private queue;
    /**
     * @param stateDir - absolute plugin state directory.
     * @param limits - collection bounds; omitted uses documented defaults.
     */
    constructor(stateDir: string, limits?: StoreLimits);
    /** Absolute state file path. */
    get file(): string;
    private open;
    private write;
    /** Apply one serialized mutation and return the committed snapshot. */
    mutate(mutator: (draft: MutableState) => void): Promise<HoardingCalicoState>;
    /** Read a stable copy of the committed document. */
    read(): Promise<HoardingCalicoState>;
    /** Read one account by id. */
    account(id: string): Promise<ChannelAccount | undefined>;
    /** Persist one account upsert. */
    upsertAccount(account: ChannelAccount): Promise<HoardingCalicoState>;
    /** Delete one account and its related subscriptions/recent state. */
    deleteAccount(id: string): Promise<HoardingCalicoState>;
    /** Persist one subscription upsert. */
    upsertSubscription(subscription: StandaloneSubscription): Promise<HoardingCalicoState>;
    /** Delete one subscription. */
    deleteSubscription(id: string): Promise<HoardingCalicoState>;
    /** Set the persisted mode. */
    setMode(mode: 'standalone' | 'managed'): Promise<HoardingCalicoState>;
    /** Persist one cursor snapshot for a platform account. */
    setCursor(accountId: string, cursor: unknown): Promise<HoardingCalicoState>;
    /** Append one inbound record. */
    addPending(record: InboundRecord): Promise<HoardingCalicoState>;
    /** Remove one or more pending records. */
    removePending(ids: readonly string[]): Promise<HoardingCalicoState>;
    /** Append one pending delivery. */
    addDelivery(delivery: PendingDelivery): Promise<HoardingCalicoState>;
    /** Replace one pending delivery. */
    updateDelivery(delivery: PendingDelivery): Promise<HoardingCalicoState>;
    /** Remove one delivery. */
    removeDelivery(id: string): Promise<HoardingCalicoState>;
    /** Mark a dedupe key at one epoch millisecond. */
    rememberDedupe(key: string, at: number): Promise<HoardingCalicoState>;
    /** Whether a dedupe key is still inside its TTL. */
    seen(key: string, ttlMs: number, now?: number): Promise<boolean>;
    /** Remember one replyable inbound target. */
    rememberRecentInbound(entry: RecentInbound): Promise<HoardingCalicoState>;
    /** Remember one recent conversation shown in the settings page. */
    rememberConversation(entry: RecentConversation): Promise<HoardingCalicoState>;
    /** Record one account error without exposing secrets. */
    setError(accountId: string, error: string | undefined): Promise<HoardingCalicoState>;
    /** Remove expired pending records, recent targets, and dedupe entries. */
    prune(now?: number): void;
}
export {};
//# sourceMappingURL=state.d.ts.map