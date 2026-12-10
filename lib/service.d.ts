/**
 * Host service of @trisetide/hoarding-calico.
 *
 * One service owns account runtimes, the inbound pipeline, the managed
 * DaybreakSentinel bridge, standalone subscription delivery, the reply tool's
 * target validation, and the settings page Remote API.
 *
 * @module @trisetide/hoarding-calico/service
 */
import type { Context } from '@deepseek-ai/cordis';
import { TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol';
import type { AccountDraft, AccountStatus, HoardingCalicoSnapshot, ChannelReplyArguments, ChannelReplyResult, NapCatDiscovery, QqLoginStart, QqLoginWait, QqOneClickResult, SessionOption, SubscriptionDraft } from './types.ts';
/** Resolved Host configuration. */
export interface HostConfig {
    readonly stateDir: string;
    readonly batchMs: number;
    readonly maxWaitMs: number;
    readonly maxPending: number;
    readonly maxRecentInbound: number;
    readonly maxDeliveries: number;
}
/** Resolve the public defaults for one Host configuration. */
export declare function resolveConfig(config: {
    readonly stateDir: string;
    readonly batchMs?: number;
    readonly maxWaitMs?: number;
    readonly maxPending?: number;
    readonly maxRecentInbound?: number;
    readonly maxDeliveries?: number;
}): HostConfig;
/**
 * Host-side Hoarding-Calico service.
 */
export declare class HoardingCalico extends TypertRemoteService {
    /** Prerequisite services. DaybreakSentinel and session-controller are injected dynamically. */
    static inject: string[];
    /** Resolves after the state document opens and account runtimes start. */
    readonly ready: Promise<void>;
    private readonly store;
    private readonly credentials;
    private readonly lifetime;
    private readonly runtimes;
    private readonly starts;
    private readonly flushTimers;
    private readonly delivering;
    private readonly batchMs;
    private readonly maxWaitMs;
    private readonly statuses;
    private readonly inFlight;
    private mode;
    private managerStatus;
    private gate;
    private gateDelivery;
    private gateCleanup;
    private kindDisposers;
    private sessionController;
    private sessionQuery;
    private tick;
    private pumpChain;
    private closed;
    private lastError;
    /**
     * @param ctx - Host context.
     * @param config - state directory and queue bounds.
     */
    constructor(ctx: Context, config: HostConfig);
    private bootstrap;
    /** @internal Stop the service lifetime. */
    dispose(): void;
    private detachGate;
    private refreshGateDelivery;
    private registerKinds;
    private disposeKinds;
    private syncAccounts;
    private startAccount;
    private startAccountNow;
    private restartAccount;
    private ingest;
    private pump;
    private materializeManaged;
    private publishPending;
    private routeStandalone;
    private configBatch;
    private configMaxWait;
    private scheduleFlush;
    private subscriptionMatches;
    private clearFlush;
    private processDelivery;
    /** Read one settings snapshot. */
    snapshot(): Promise<HoardingCalicoSnapshot>;
    private accountView;
    /** Change the persisted mode. */
    setMode(mode: 'standalone' | 'managed'): Promise<HoardingCalicoSnapshot>;
    /** Create or update one account. */
    upsertAccount(draft: AccountDraft): Promise<HoardingCalicoSnapshot>;
    private nextAccountId;
    private buildAccount;
    /** Delete one account and its credentials. */
    deleteAccount(id: string): Promise<HoardingCalicoSnapshot>;
    /** Restart and return one account's current status. */
    testAccount(id: string): Promise<AccountStatus>;
    /** Create or update one standalone subscription. */
    upsertSubscription(draft: SubscriptionDraft): Promise<HoardingCalicoSnapshot>;
    /** Delete one standalone subscription. */
    deleteSubscription(id: string): Promise<HoardingCalicoSnapshot>;
    /** List selectable DSH sessions for the subscription editor. */
    listSessions(): Promise<readonly SessionOption[]>;
    /** Scan local NapCat configuration directories. */
    discoverNapCat(): Promise<NapCatDiscovery>;
    /** Adopt one discovered local NapCat instance without asking for its token. */
    adoptNapCat(instanceId: string): Promise<HoardingCalicoSnapshot>;
    private qqWebUi;
    /** Fetch a fresh NapCat login QR SVG. */
    qqLoginStart(accountId: string): Promise<QqLoginStart>;
    /** Long-poll NapCat login status for the settings page. */
    qqLoginWait(accountId: string): Promise<QqLoginWait>;
    /** Add the dedicated reverse client to NapCat's OneBot config. */
    qqOneClick(accountId: string): Promise<QqOneClickResult>;
    /** Resolve one inbound target for channel_reply. */
    reply(args: ChannelReplyArguments, signal: AbortSignal): Promise<ChannelReplyResult>;
}
//# sourceMappingURL=service.d.ts.map