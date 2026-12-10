/**
 * Host service of @trisetide/hoarding-calico.
 *
 * One service owns account runtimes, the inbound pipeline, the managed
 * DaybreakSentinel bridge, standalone subscription delivery, the reply tool's
 * target validation, and the settings page Remote API.
 *
 * @module @trisetide/hoarding-calico/service
 */
var __runInitializers = (this && this.__runInitializers) || function (thisArg, initializers, value) {
    var useValue = arguments.length > 2;
    for (var i = 0; i < initializers.length; i++) {
        value = useValue ? initializers[i].call(thisArg, value) : initializers[i].call(thisArg);
    }
    return useValue ? value : void 0;
};
var __esDecorate = (this && this.__esDecorate) || function (ctor, descriptorIn, decorators, contextIn, initializers, extraInitializers) {
    function accept(f) { if (f !== void 0 && typeof f !== "function") throw new TypeError("Function expected"); return f; }
    var kind = contextIn.kind, key = kind === "getter" ? "get" : kind === "setter" ? "set" : "value";
    var target = !descriptorIn && ctor ? contextIn["static"] ? ctor : ctor.prototype : null;
    var descriptor = descriptorIn || (target ? Object.getOwnPropertyDescriptor(target, contextIn.name) : {});
    var _, done = false;
    for (var i = decorators.length - 1; i >= 0; i--) {
        var context = {};
        for (var p in contextIn) context[p] = p === "access" ? {} : contextIn[p];
        for (var p in contextIn.access) context.access[p] = contextIn.access[p];
        context.addInitializer = function (f) { if (done) throw new TypeError("Cannot add initializers after decoration has completed"); extraInitializers.push(accept(f || null)); };
        var result = (0, decorators[i])(kind === "accessor" ? { get: descriptor.get, set: descriptor.set } : descriptor[key], context);
        if (kind === "accessor") {
            if (result === void 0) continue;
            if (result === null || typeof result !== "object") throw new TypeError("Object expected");
            if (_ = accept(result.get)) descriptor.get = _;
            if (_ = accept(result.set)) descriptor.set = _;
            if (_ = accept(result.init)) initializers.unshift(_);
        }
        else if (_ = accept(result)) {
            if (kind === "field") initializers.unshift(_);
            else descriptor[key] = _;
        }
    }
    if (target) Object.defineProperty(target, contextIn.name, descriptor);
    done = true;
};
import { Remote, RemoteError, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol';
import { brandString } from '@deepseek-ai/dsh-brand';
import { HoardingCalicoCredentials } from "./credentials.js";
import { HoardingCalicoStore } from "./state.js";
import { HoardingCalicoError } from "./errors.js";
import { DEFAULT_BATCH_MS, DEFAULT_MAX_PENDING, DEFAULT_MAX_WAIT_MS, KIND_DEFINITIONS, MAX_EVENT_BYTES, PLUGIN_ID, SOURCE, kindOf, } from "./constants.js";
import { buildInboundContent, formatInboundText, messageSummary } from "./inbound.js";
import { FeishuAdapter } from "./platforms/feishu.js";
import { KookAdapter } from "./platforms/kook.js";
import { QqAdapter } from "./platforms/qq.js";
import { discoverNapCat, NapCatWebUi, readNapCatToken, waitForLogin } from "./platforms/qq-webui.js";
import QRCode from 'qrcode';
/** One configured account with its public view. */
function str(value) {
    return typeof value === 'string' ? value : '';
}
function num(value, fallback) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
}
function slug(value) {
    return value.toLowerCase().replace(/[^a-z0-9]+/gu, '-').replace(/^-+|-+$/gu, '');
}
function now() {
    return Date.now();
}
function fail(error) {
    if (error instanceof HoardingCalicoError) {
        throw new RemoteError(`hoardingCalico/${error.code}`, error.message, error.details);
    }
    throw error;
}
/** Resolve the public defaults for one Host configuration. */
export function resolveConfig(config) {
    return {
        stateDir: config.stateDir,
        batchMs: config.batchMs ?? DEFAULT_BATCH_MS,
        maxWaitMs: config.maxWaitMs ?? DEFAULT_MAX_WAIT_MS,
        maxPending: config.maxPending ?? DEFAULT_MAX_PENDING,
        maxRecentInbound: config.maxRecentInbound ?? 500,
        maxDeliveries: config.maxDeliveries ?? 500,
    };
}
/**
 * Host-side Hoarding-Calico service.
 */
let HoardingCalico = (() => {
    let _classSuper = TypertRemoteService;
    let _instanceExtraInitializers = [];
    let _snapshot_decorators;
    let _setMode_decorators;
    let _upsertAccount_decorators;
    let _deleteAccount_decorators;
    let _testAccount_decorators;
    let _upsertSubscription_decorators;
    let _deleteSubscription_decorators;
    let _listSessions_decorators;
    let _discoverNapCat_decorators;
    let _adoptNapCat_decorators;
    let _qqLoginStart_decorators;
    let _qqLoginWait_decorators;
    let _qqOneClick_decorators;
    return class HoardingCalico extends _classSuper {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
            _snapshot_decorators = [Remote('state')];
            _setMode_decorators = [Remote('setMode')];
            _upsertAccount_decorators = [Remote('upsertAccount')];
            _deleteAccount_decorators = [Remote('deleteAccount')];
            _testAccount_decorators = [Remote('testAccount')];
            _upsertSubscription_decorators = [Remote('upsertSubscription')];
            _deleteSubscription_decorators = [Remote('deleteSubscription')];
            _listSessions_decorators = [Remote('listSessions')];
            _discoverNapCat_decorators = [Remote('discoverNapCat')];
            _adoptNapCat_decorators = [Remote('adoptNapCat')];
            _qqLoginStart_decorators = [Remote('qqLoginStart')];
            _qqLoginWait_decorators = [Remote('qqLoginWait')];
            _qqOneClick_decorators = [Remote('qqOneClick')];
            __esDecorate(this, null, _snapshot_decorators, { kind: "method", name: "snapshot", static: false, private: false, access: { has: obj => "snapshot" in obj, get: obj => obj.snapshot }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _setMode_decorators, { kind: "method", name: "setMode", static: false, private: false, access: { has: obj => "setMode" in obj, get: obj => obj.setMode }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _upsertAccount_decorators, { kind: "method", name: "upsertAccount", static: false, private: false, access: { has: obj => "upsertAccount" in obj, get: obj => obj.upsertAccount }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _deleteAccount_decorators, { kind: "method", name: "deleteAccount", static: false, private: false, access: { has: obj => "deleteAccount" in obj, get: obj => obj.deleteAccount }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _testAccount_decorators, { kind: "method", name: "testAccount", static: false, private: false, access: { has: obj => "testAccount" in obj, get: obj => obj.testAccount }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _upsertSubscription_decorators, { kind: "method", name: "upsertSubscription", static: false, private: false, access: { has: obj => "upsertSubscription" in obj, get: obj => obj.upsertSubscription }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _deleteSubscription_decorators, { kind: "method", name: "deleteSubscription", static: false, private: false, access: { has: obj => "deleteSubscription" in obj, get: obj => obj.deleteSubscription }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _listSessions_decorators, { kind: "method", name: "listSessions", static: false, private: false, access: { has: obj => "listSessions" in obj, get: obj => obj.listSessions }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _discoverNapCat_decorators, { kind: "method", name: "discoverNapCat", static: false, private: false, access: { has: obj => "discoverNapCat" in obj, get: obj => obj.discoverNapCat }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _adoptNapCat_decorators, { kind: "method", name: "adoptNapCat", static: false, private: false, access: { has: obj => "adoptNapCat" in obj, get: obj => obj.adoptNapCat }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _qqLoginStart_decorators, { kind: "method", name: "qqLoginStart", static: false, private: false, access: { has: obj => "qqLoginStart" in obj, get: obj => obj.qqLoginStart }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _qqLoginWait_decorators, { kind: "method", name: "qqLoginWait", static: false, private: false, access: { has: obj => "qqLoginWait" in obj, get: obj => obj.qqLoginWait }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _qqOneClick_decorators, { kind: "method", name: "qqOneClick", static: false, private: false, access: { has: obj => "qqOneClick" in obj, get: obj => obj.qqOneClick }, metadata: _metadata }, null, _instanceExtraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        /** Prerequisite services. DaybreakSentinel and session-controller are injected dynamically. */
        static inject = ['attachments', 'credentials'];
        /** Resolves after the state document opens and account runtimes start. */
        ready = __runInitializers(this, _instanceExtraInitializers);
        store;
        credentials;
        lifetime = new AbortController();
        runtimes = new Map();
        starts = new Map();
        flushTimers = new Map();
        delivering = new Set();
        batchMs;
        maxWaitMs;
        statuses = new Map();
        inFlight = new Set();
        mode = 'standalone';
        managerStatus = 'missing';
        gate;
        gateDelivery;
        gateCleanup;
        kindDisposers = [];
        sessionController;
        sessionQuery;
        tick;
        pumpChain = Promise.resolve();
        closed = false;
        lastError;
        /**
         * @param ctx - Host context.
         * @param config - state directory and queue bounds.
         */
        constructor(ctx, config) {
            super(ctx, 'hoardingCalico', { namespace: 'hoardingCalico' });
            this.batchMs = config.batchMs;
            this.maxWaitMs = config.maxWaitMs;
            this.store = new HoardingCalicoStore(config.stateDir, {
                maxPending: config.maxPending,
                maxDeliveries: config.maxDeliveries,
                maxDedupe: 2_000,
                maxRecentInbound: config.maxRecentInbound,
                maxRecentConversations: 100,
            });
            this.credentials = new HoardingCalicoCredentials(ctx);
            this.ready = this.bootstrap();
        }
        async bootstrap() {
            await this.store.ready;
            this.mode = (await this.store.read()).mode;
            this.ctx.inject(['daybreakSentinel'], (scope) => {
                const gate = scope.get('daybreakSentinel');
                if (gate === undefined)
                    return;
                this.gate = gate;
                this.managerStatus = 'starting';
                let disposed = false;
                void (async () => {
                    try {
                        await gate.ready;
                        if (disposed || this.gate !== gate)
                            return;
                        this.managerStatus = 'ready';
                        await this.refreshGateDelivery();
                        if (this.mode === 'managed')
                            this.registerKinds();
                        await this.pump();
                    }
                    catch (error) {
                        this.lastError = error instanceof Error ? error.message : String(error);
                    }
                })();
                return () => {
                    disposed = true;
                    this.detachGate(gate);
                };
            });
            this.ctx.inject(['sessionController'], (scope) => {
                this.sessionController = scope.get('sessionController');
                return () => { this.sessionController = undefined; };
            });
            this.ctx.inject(['sessionQuery'], (scope) => {
                this.sessionQuery = scope.get('sessionQuery');
                return () => { this.sessionQuery = undefined; };
            });
            await this.syncAccounts();
            const gateFallback = setTimeout(() => {
                if (this.gate !== undefined || this.mode !== 'managed')
                    return;
                this.mode = 'standalone';
                void this.store.setMode('standalone').catch((error) => {
                    this.lastError = error instanceof Error ? error.message : String(error);
                });
            }, 0);
            this.lifetime.signal.addEventListener('abort', () => { clearTimeout(gateFallback); }, { once: true });
            this.tick = setInterval(() => { void this.pump(); }, 5_000);
            this.lifetime.signal.addEventListener('abort', () => {
                this.closed = true;
                if (this.tick !== undefined)
                    clearInterval(this.tick);
                this.tick = undefined;
                for (const timer of this.flushTimers.values())
                    clearTimeout(timer);
                this.flushTimers.clear();
                for (const runtime of this.runtimes.values())
                    void runtime.adapter.stop();
                this.runtimes.clear();
                this.disposeKinds();
            }, { once: true });
        }
        /** @internal Stop the service lifetime. */
        dispose() {
            this.lifetime.abort();
        }
        detachGate(gate) {
            if (this.gate !== gate)
                return;
            this.disposeKinds();
            this.gate = undefined;
            this.managerStatus = 'missing';
            this.gateDelivery = undefined;
            this.gateCleanup?.();
            this.gateCleanup = undefined;
            if (this.mode === 'managed') {
                this.mode = 'standalone';
                void this.store.setMode('standalone').catch((error) => {
                    this.lastError = error instanceof Error ? error.message : String(error);
                });
            }
        }
        async refreshGateDelivery() {
            const gate = this.gate;
            if (gate === undefined)
                return;
            try {
                const settings = await gate.settings();
                this.gateDelivery = settings.publishDelivery;
            }
            catch {
                this.gateDelivery = undefined;
            }
        }
        registerKinds() {
            if (this.gate === undefined || this.kindDisposers.length > 0)
                return;
            try {
                for (const definition of KIND_DEFINITIONS) {
                    this.kindDisposers.push(this.gate.registerContextKind({
                        kind: definition.kind,
                        nameZh: definition.nameZh,
                        description: definition.description,
                        activeByDefault: true,
                        ttlMs: 10 * 60_000,
                        maxBytes: MAX_EVENT_BYTES,
                        maxQueueDepth: 64,
                    }));
                }
            }
            catch (error) {
                this.disposeKinds();
                this.lastError = error instanceof Error ? error.message : String(error);
            }
        }
        disposeKinds() {
            const disposers = this.kindDisposers.splice(0);
            for (const dispose of disposers.reverse()) {
                try {
                    dispose();
                }
                catch { /* disposal is best-effort */ }
            }
        }
        async syncAccounts() {
            const state = await this.store.read();
            const wanted = new Set(state.accounts.filter(account => account.enabled).map(account => account.id));
            for (const id of [...this.runtimes.keys()]) {
                if (wanted.has(id))
                    continue;
                const runtime = this.runtimes.get(id);
                this.runtimes.delete(id);
                await runtime?.adapter.stop();
            }
            for (const account of state.accounts) {
                if (!account.enabled) {
                    this.statuses.set(account.id, { phase: 'disabled', since: now() });
                    continue;
                }
                if (!this.runtimes.has(account.id))
                    void this.startAccount(account);
            }
        }
        async startAccount(account) {
            const previous = this.starts.get(account.id) ?? Promise.resolve();
            const task = previous.then(async () => {
                await this.startAccountNow(account);
            });
            this.starts.set(account.id, task.then(() => undefined, () => undefined));
            await task;
        }
        async startAccountNow(account) {
            const old = this.runtimes.get(account.id);
            if (old !== undefined) {
                this.runtimes.delete(account.id);
                await old.adapter.stop();
            }
            const secrets = await this.credentials.read(account.id);
            const token = {};
            const callbacks = {
                onInbound: (message) => { void this.ingest(message); },
                onStatus: (status) => {
                    const runtime = this.runtimes.get(account.id);
                    if (runtime !== undefined && runtime.token === token)
                        runtime.status = status;
                    const current = this.runtimes.get(account.id);
                    if (current === undefined || current.token !== token)
                        return;
                    this.statuses.set(account.id, status);
                    if (status.phase === 'error' && status.detail !== undefined)
                        void this.store.setError(account.id, status.detail);
                },
            };
            let adapter;
            try {
                if (account.channel === 'feishu')
                    adapter = new FeishuAdapter({ account, secrets, callbacks, logger: this.ctx.logger });
                else if (account.channel === 'kook')
                    adapter = new KookAdapter({ account, secrets, callbacks, logger: this.ctx.logger });
                else
                    adapter = new QqAdapter({ account, secrets, callbacks, logger: this.ctx.logger });
            }
            catch (error) {
                const detail = error instanceof Error ? error.message : String(error);
                this.statuses.set(account.id, { phase: 'error', detail, since: now() });
                return;
            }
            const status = { phase: 'connecting', since: now() };
            this.runtimes.set(account.id, { adapter, token, status });
            this.statuses.set(account.id, status);
            void adapter.start().catch((error) => {
                const runtime = this.runtimes.get(account.id);
                if (runtime === undefined || runtime.token !== token)
                    return;
                const detail = error instanceof Error ? error.message : String(error);
                this.statuses.set(account.id, { phase: 'error', detail, since: now() });
                void this.store.setError(account.id, detail);
            });
        }
        async restartAccount(id) {
            const account = (await this.store.read()).accounts.find(value => value.id === id);
            if (account === undefined)
                return;
            await this.startAccount(account);
        }
        async ingest(raw) {
            const key = `${raw.accountId}:${raw.conversation.id}:${raw.message.id}`;
            if (this.inFlight.has(key))
                return;
            if (await this.store.seen(key, 24 * 60 * 60_000))
                return;
            this.inFlight.add(key);
            try {
                const record = {
                    id: key,
                    accountId: raw.accountId,
                    channel: raw.channel,
                    conversation: raw.conversation,
                    message: raw.message,
                    text: raw.text,
                    attachments: raw.attachments,
                    receivedAt: now(),
                    expiresAt: now() + 10 * 60_000,
                };
                await this.store.addPending(record);
                await this.store.rememberDedupe(key, now());
                await this.store.rememberRecentInbound({
                    channel: raw.channel,
                    accountId: raw.accountId,
                    conversation: raw.conversation.id,
                    messageId: raw.message.id,
                    sessionIds: [],
                    at: now(),
                });
                await this.store.rememberConversation({
                    channel: raw.channel,
                    accountId: raw.accountId,
                    conversation: raw.conversation.id,
                    type: raw.conversation.type,
                    ...(raw.conversation.title === undefined ? {} : { title: raw.conversation.title }),
                    lastAt: now(),
                });
                this.statuses.set(raw.accountId, {
                    ...(this.statuses.get(raw.accountId) ?? { phase: 'connected', since: now() }),
                    phase: 'connected',
                    lastInboundAt: now(),
                });
                await this.pump();
            }
            catch (error) {
                this.lastError = error instanceof Error ? error.message : String(error);
                await this.store.setError(raw.accountId, this.lastError);
            }
            finally {
                this.inFlight.delete(key);
            }
        }
        async pump() {
            if (this.closed)
                return;
            const task = this.pumpChain.then(async () => {
                const state = await this.store.read();
                for (const record of state.pending) {
                    try {
                        if (this.mode === 'managed')
                            await this.publishPending(record);
                        else
                            await this.routeStandalone(record);
                    }
                    catch (error) {
                        this.lastError = error instanceof Error ? error.message : String(error);
                        await this.store.setError(record.accountId, this.lastError);
                    }
                }
                const latest = await this.store.read();
                for (const delivery of latest.deliveries)
                    await this.processDelivery(delivery);
            });
            this.pumpChain = task.then(() => undefined, () => undefined);
            await task;
        }
        async materializeManaged(record) {
            const runtime = this.runtimes.get(record.accountId);
            if (runtime === undefined)
                throw new HoardingCalicoError('PLATFORM_CONNECT_FAILED', '账号连接未就绪');
            const parts = [{ type: 'text', text: formatInboundText(record) }];
            for (const source of record.attachments) {
                const image = await runtime.adapter.download(source);
                parts.push({ type: 'image', mediaType: image.mediaType, data: image.data });
            }
            const admitted = await this.ctx.attachments.admitPromptContent(parts);
            const images = admitted.filter((part) => part.type === 'image');
            return {
                content: buildInboundContent(record, images),
                params: {
                    channel: record.channel,
                    accountId: record.accountId,
                    conversation: record.conversation,
                    message: record.message,
                    attachments: images.map(part => part.attachment),
                },
            };
        }
        async publishPending(record) {
            if (this.gate === undefined || this.managerStatus !== 'ready')
                return;
            const material = await this.materializeManaged(record);
            await this.gate.publish({
                id: record.id,
                kind: kindOf(record.channel),
                source: SOURCE,
                summary: messageSummary(record),
                params: material.params,
                content: material.content,
                active: true,
                dedupeKey: record.id,
                origin: {
                    plugin: PLUGIN_ID,
                    instance: record.accountId,
                    channel: record.channel,
                    conversation: record.conversation.id,
                },
            });
            await this.store.removePending([record.id]);
        }
        async routeStandalone(record) {
            const state = await this.store.read();
            if (state.deliveries.some(delivery => delivery.inboundIds.includes(record.id)))
                return;
            const matches = state.subscriptions.filter(subscription => this.subscriptionMatches(subscription, record));
            const sessions = [...new Set(matches.map(subscription => subscription.sessionId))];
            if (sessions.length === 0) {
                await this.store.removePending([record.id]);
                return;
            }
            const stamp = now();
            for (const sessionId of sessions) {
                const subscriptionId = matches.find(subscription => subscription.sessionId === sessionId)?.id ?? '';
                const existing = state.deliveries.find(delivery => delivery.sessionId === sessionId
                    && delivery.subscriptionId === subscriptionId
                    && delivery.attempts === 0
                    && stamp <= delivery.flushAt);
                if (existing !== undefined) {
                    const flushAt = Math.min(existing.createdAt + this.configMaxWait(), stamp + this.configBatch());
                    await this.store.updateDelivery({
                        ...existing,
                        inboundIds: [...existing.inboundIds, record.id],
                        flushAt,
                        nextAttemptAt: Math.min(existing.nextAttemptAt, flushAt),
                    });
                }
                else {
                    const flushAt = stamp + Math.min(this.configBatch(), this.configMaxWait());
                    const delivery = {
                        id: `${record.id}:${sessionId}`,
                        sessionId,
                        subscriptionId,
                        inboundIds: [record.id],
                        createdAt: stamp,
                        flushAt,
                        nextAttemptAt: flushAt,
                        attempts: 0,
                    };
                    await this.store.addDelivery(delivery);
                    this.scheduleFlush(delivery);
                }
                await this.store.rememberRecentInbound({
                    channel: record.channel,
                    accountId: record.accountId,
                    conversation: record.conversation.id,
                    messageId: record.message.id,
                    sessionIds: [sessionId],
                    at: stamp,
                });
            }
        }
        configBatch() {
            // Kept as methods so the composition defaults remain the only tunables.
            return this.batchMs;
        }
        configMaxWait() {
            return this.maxWaitMs;
        }
        scheduleFlush(delivery) {
            const existing = this.flushTimers.get(delivery.id);
            if (existing !== undefined)
                clearTimeout(existing);
            const delay = Math.max(0, delivery.nextAttemptAt - now());
            const timer = setTimeout(() => {
                this.flushTimers.delete(delivery.id);
                void this.pump();
            }, delay);
            timer.unref?.();
            this.flushTimers.set(delivery.id, timer);
        }
        subscriptionMatches(subscription, record) {
            if (!subscription.enabled || subscription.channel !== record.channel)
                return false;
            if (subscription.accountId !== '*' && subscription.accountId !== record.accountId)
                return false;
            if (subscription.scope === 'private' && record.conversation.type !== 'private')
                return false;
            if (subscription.scope === 'group' && record.conversation.type !== 'group')
                return false;
            if (subscription.scope === 'specific' && !subscription.conversationIds.includes(record.conversation.id))
                return false;
            return true;
        }
        clearFlush(id) {
            const timer = this.flushTimers.get(id);
            if (timer !== undefined)
                clearTimeout(timer);
            this.flushTimers.delete(id);
        }
        async processDelivery(delivery) {
            if (this.delivering.has(delivery.id))
                return;
            if (delivery.nextAttemptAt > now()) {
                this.scheduleFlush(delivery);
                return;
            }
            const controller = this.sessionController;
            if (controller === undefined)
                return;
            const state = await this.store.read();
            const current = state.deliveries.find(candidate => candidate.id === delivery.id);
            if (current === undefined) {
                this.clearFlush(delivery.id);
                return;
            }
            const records = state.pending.filter(record => current.inboundIds.includes(record.id));
            if (records.length === 0) {
                await this.store.removeDelivery(current.id);
                this.clearFlush(current.id);
                return;
            }
            this.delivering.add(current.id);
            try {
                const parts = [];
                for (const record of records) {
                    parts.push({ type: 'text', text: formatInboundText(record) });
                    const runtime = this.runtimes.get(record.accountId);
                    if (runtime === undefined)
                        throw new HoardingCalicoError('PLATFORM_CONNECT_FAILED', '账号连接未就绪');
                    for (const source of record.attachments) {
                        const image = await runtime.adapter.download(source);
                        parts.push({ type: 'image', mediaType: image.mediaType, data: image.data });
                    }
                }
                await controller.prompt({
                    requestId: brandString(`hoarding-calico:${current.id}`),
                    sessionId: brandString(current.sessionId),
                    mode: 'queue',
                    content: parts,
                }, this.lifetime.signal);
                await this.store.removeDelivery(current.id);
                this.clearFlush(current.id);
                const after = await this.store.read();
                for (const record of records) {
                    if (!after.deliveries.some(candidate => candidate.inboundIds.includes(record.id))) {
                        await this.store.removePending([record.id]);
                        const target = after.recentInbound.find(entry => entry.channel === record.channel
                            && entry.accountId === record.accountId
                            && entry.conversation === record.conversation.id
                            && entry.messageId === record.message.id);
                        if (target !== undefined && !target.sessionIds.includes(current.sessionId)) {
                            await this.store.rememberRecentInbound({ ...target, sessionIds: [...target.sessionIds, current.sessionId], at: target.at });
                        }
                    }
                }
            }
            catch (error) {
                const attempts = current.attempts + 1;
                const detail = error instanceof Error ? error.message : String(error);
                await this.store.setError(records[0]?.accountId ?? '_global', detail);
                if (attempts >= 8) {
                    await this.store.removeDelivery(current.id);
                    this.clearFlush(current.id);
                    await this.store.removePending(records.map(record => record.id));
                }
                else {
                    const next = {
                        ...current,
                        attempts,
                        lastError: detail,
                        nextAttemptAt: now() + Math.min(30_000, 1_000 * 2 ** attempts),
                    };
                    await this.store.updateDelivery(next);
                    this.scheduleFlush(next);
                }
            }
            finally {
                this.delivering.delete(current.id);
            }
        }
        /** Read one settings snapshot. */
        async snapshot() {
            try {
                await this.store.ready;
                const state = await this.store.read();
                await this.refreshGateDelivery();
                const accounts = await Promise.all(state.accounts.map(async (account) => this.accountView(account)));
                return {
                    mode: this.mode,
                    managerAvailable: this.gate !== undefined,
                    managerStatus: this.managerStatus,
                    managedKindCount: this.kindDisposers.length,
                    ...(this.gateDelivery === undefined ? {} : { gateDelivery: this.gateDelivery }),
                    accounts,
                    subscriptions: state.subscriptions,
                    backlog: { pending: state.pending.length, deliveries: state.deliveries.length },
                    recentConversations: state.recentConversations,
                    ...(this.lastError === undefined ? {} : { lastError: this.lastError }),
                };
            }
            catch (error) {
                fail(error);
            }
        }
        async accountView(account) {
            const secrets = await this.credentials.read(account.id);
            return {
                id: account.id,
                channel: account.channel,
                name: account.name,
                enabled: account.enabled,
                config: account.config,
                hasSecret: account.channel === 'feishu' ? secrets.appSecret !== undefined
                    : account.channel === 'kook' ? secrets.botToken !== undefined
                        : true,
                hasWebuiSecret: secrets.webuiToken !== undefined,
                status: this.statuses.get(account.id) ?? { phase: account.enabled ? 'connecting' : 'disabled', since: now() },
            };
        }
        /** Change the persisted mode. */
        async setMode(mode) {
            try {
                if (mode === 'managed' && this.gate === undefined) {
                    throw new HoardingCalicoError('MANAGER_UNAVAILABLE', 'DaybreakSentinel 未启用，不能进入托管模式');
                }
                const state = await this.store.read();
                if (state.pending.length > 0 || state.deliveries.length > 0) {
                    throw new HoardingCalicoError('MODE_SWITCH_PENDING', '还有待投递消息，稍后再切换模式');
                }
                await this.store.setMode(mode);
                this.mode = mode;
                if (mode === 'managed')
                    this.registerKinds();
                else
                    this.disposeKinds();
                return await this.snapshot();
            }
            catch (error) {
                fail(error);
            }
        }
        /** Create or update one account. */
        async upsertAccount(draft) {
            try {
                const state = await this.store.read();
                const existing = draft.id === undefined ? undefined : state.accounts.find(account => account.id === draft.id);
                if (existing !== undefined && existing.channel !== draft.channel) {
                    throw new HoardingCalicoError('ACCOUNT_INVALID', '账号渠道不能修改');
                }
                const id = existing?.id ?? this.nextAccountId(draft.channel, draft.name, state.accounts);
                const account = this.buildAccount(draft, id, existing);
                await this.store.upsertAccount(account);
                if (draft.secret !== undefined && draft.secret !== '') {
                    if (draft.secret === null)
                        await this.credentials.clear(id);
                    else {
                        const current = await this.credentials.read(id);
                        const next = { ...current, ...(draft.channel === 'feishu' ? { appSecret: draft.secret } : draft.channel === 'kook' ? { botToken: draft.secret } : { accessToken: draft.secret }) };
                        await this.credentials.save(id, next);
                    }
                }
                if (draft.webuiSecret !== undefined && draft.webuiSecret !== '' && draft.channel === 'qq') {
                    if (draft.webuiSecret === null) {
                        const current = await this.credentials.read(id);
                        const next = { ...current };
                        delete next.webuiToken;
                        await this.credentials.save(id, next);
                    }
                    else {
                        const current = await this.credentials.read(id);
                        await this.credentials.save(id, { ...current, webuiToken: draft.webuiSecret });
                    }
                }
                await this.restartAccount(id);
                return await this.snapshot();
            }
            catch (error) {
                fail(error);
            }
        }
        nextAccountId(channel, name, accounts) {
            const base = slug(name) === '' ? `${channel}-account` : `${channel}-${slug(name)}`;
            let id = /^[a-z]/u.test(base) ? base : `${channel}-${base}`;
            let suffix = 2;
            while (accounts.some(account => account.id === id)) {
                id = `${base}-${String(suffix)}`;
                suffix += 1;
            }
            return id;
        }
        buildAccount(draft, id, existing) {
            if (!/^[a-z][a-z0-9-]*$/u.test(id))
                throw new HoardingCalicoError('ACCOUNT_INVALID', `账号 id 不合法: ${id}`);
            if (draft.name.trim() === '')
                throw new HoardingCalicoError('ACCOUNT_INVALID', '账号名称不能为空');
            const createdAt = existing?.createdAt ?? new Date().toISOString();
            const updatedAt = new Date().toISOString();
            if (draft.channel === 'feishu') {
                const config = draft.config;
                if (str(config.appId).trim() === '')
                    throw new HoardingCalicoError('ACCOUNT_INVALID', '飞书 App ID 不能为空');
                return { id, channel: 'feishu', name: draft.name.trim(), enabled: draft.enabled, createdAt, updatedAt, config: { appId: str(config.appId).trim(), apiBaseUrl: str(config.apiBaseUrl) || 'https://open.feishu.cn' } };
            }
            if (draft.channel === 'kook') {
                const config = draft.config;
                return { id, channel: 'kook', name: draft.name.trim(), enabled: draft.enabled, createdAt, updatedAt, config: { apiBaseUrl: str(config.apiBaseUrl) || 'https://www.kookapp.cn/api/v3', useKMarkdown: config.useKMarkdown !== false, replyWithQuote: config.replyWithQuote !== false } };
            }
            const config = draft.config;
            const mode = config.mode === 'direct' ? 'direct' : 'reverse';
            const host = str(config.host).trim() || '127.0.0.1';
            const port = num(config.port, 8098);
            if (port < 1 || port > 65_535)
                throw new HoardingCalicoError('ACCOUNT_INVALID', 'QQ 端口不合法');
            const webuiUrl = str(config.webuiUrl).trim();
            return { id, channel: 'qq', name: draft.name.trim(), enabled: draft.enabled, createdAt, updatedAt, config: { mode, host, port, ...(str(config.selfId).trim() === '' ? {} : { selfId: str(config.selfId).trim() }), ...(webuiUrl === '' ? {} : { webuiUrl }) } };
        }
        /** Delete one account and its credentials. */
        async deleteAccount(id) {
            try {
                const runtime = this.runtimes.get(id);
                this.runtimes.delete(id);
                await runtime?.adapter.stop();
                await this.store.deleteAccount(id);
                await this.credentials.clear(id);
                this.statuses.delete(id);
                return await this.snapshot();
            }
            catch (error) {
                fail(error);
            }
        }
        /** Restart and return one account's current status. */
        async testAccount(id) {
            try {
                const account = (await this.store.read()).accounts.find(value => value.id === id);
                if (account === undefined)
                    throw new HoardingCalicoError('ACCOUNT_UNKNOWN', `账号不存在: ${id}`);
                if (!this.runtimes.has(id))
                    await this.startAccount(account);
                else if (this.statuses.get(id)?.phase === 'error')
                    await this.startAccount(account);
                await new Promise((resolve) => setTimeout(resolve, 400));
                return this.statuses.get(id) ?? { phase: 'connecting', since: now() };
            }
            catch (error) {
                fail(error);
            }
        }
        /** Create or update one standalone subscription. */
        async upsertSubscription(draft) {
            try {
                const id = draft.id ?? `sub-${randomId()}`;
                const subscription = {
                    id,
                    ...(draft.name === undefined || draft.name.trim() === '' ? {} : { name: draft.name.trim() }),
                    channel: draft.channel,
                    accountId: draft.accountId,
                    scope: draft.scope,
                    conversationIds: [...new Set(draft.conversationIds.map(value => value.trim()).filter(value => value !== ''))],
                    sessionId: draft.sessionId,
                    enabled: draft.enabled,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                };
                if (subscription.scope === 'specific' && subscription.conversationIds.length === 0) {
                    throw new HoardingCalicoError('CONFIG_INVALID', '指定会话模式至少需要一个会话 ID');
                }
                await this.store.upsertSubscription(subscription);
                return await this.snapshot();
            }
            catch (error) {
                fail(error);
            }
        }
        /** Delete one standalone subscription. */
        async deleteSubscription(id) {
            try {
                await this.store.deleteSubscription(id);
                return await this.snapshot();
            }
            catch (error) {
                fail(error);
            }
        }
        /** List selectable DSH sessions for the subscription editor. */
        async listSessions() {
            try {
                const query = this.sessionQuery;
                if (query !== undefined) {
                    const records = await query.listSessions();
                    const filtered = records.filter(record => record.header.origin !== 'subagent');
                    const titles = await query.readTitleSnapshots(filtered.map(record => brandString(record.header.id)));
                    const titleMap = new Map();
                    for (const result of titles) {
                        if (result.status === 'fulfilled' && result.value?.title !== undefined)
                            titleMap.set(result.sessionId, result.value.title.title);
                    }
                    return filtered.map((record) => {
                        const title = titleMap.get(record.header.id);
                        return {
                            id: record.header.id,
                            ...(title === undefined ? {} : { title }),
                            ...(record.header.cwd === undefined ? {} : { cwd: record.header.cwd }),
                            running: record.live,
                        };
                    });
                }
                const controller = this.sessionController;
                if (controller?.list === undefined)
                    return [];
                const response = await controller.list({}, this.lifetime.signal);
                return response.items.map(item => ({ id: item.sessionId, ...(item.cwd === undefined ? {} : { cwd: item.cwd }), running: item.running }));
            }
            catch (error) {
                fail(error);
            }
        }
        /** Scan local NapCat configuration directories. */
        async discoverNapCat() {
            try {
                return await discoverNapCat();
            }
            catch (error) {
                fail(error);
            }
        }
        /** Adopt one discovered local NapCat instance without asking for its token. */
        async adoptNapCat(instanceId) {
            try {
                const discovery = await discoverNapCat();
                const instance = discovery.instances.find(value => value.id === instanceId);
                if (instance === undefined)
                    throw new HoardingCalicoError('QQ_WEBUI_UNAVAILABLE', 'NapCat 实例不存在或已失效');
                const token = await readNapCatToken(instance.configDir);
                const state = await this.store.read();
                const id = this.nextAccountId('qq', `napcat-${instance.qq ?? instance.id}`, state.accounts);
                const account = {
                    id,
                    channel: 'qq',
                    name: `NapCat ${instance.qq ?? instance.id}`,
                    enabled: true,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                    config: {
                        mode: 'reverse',
                        host: '127.0.0.1',
                        port: 8098,
                        ...(instance.qq === undefined ? {} : { selfId: instance.qq }),
                        webuiUrl: instance.webuiUrl,
                    },
                };
                await this.store.upsertAccount(account);
                await this.credentials.save(id, { webuiToken: token });
                await this.restartAccount(id);
                return await this.snapshot();
            }
            catch (error) {
                fail(error);
            }
        }
        async qqWebUi(accountId) {
            const account = (await this.store.read()).accounts.find(value => value.id === accountId);
            if (account === undefined || account.channel !== 'qq')
                throw new HoardingCalicoError('ACCOUNT_UNKNOWN', 'QQ 账号不存在');
            if (account.config.webuiUrl === undefined || account.config.webuiUrl.trim() === '') {
                throw new HoardingCalicoError('QQ_WEBUI_UNAVAILABLE', 'QQ 账号未配置 NapCat WebUI 地址');
            }
            const secrets = await this.credentials.read(accountId);
            if (secrets.webuiToken === undefined)
                throw new HoardingCalicoError('QQ_WEBUI_UNAVAILABLE', 'QQ 账号未配置 NapCat WebUI token');
            return new NapCatWebUi(account.config.webuiUrl, secrets.webuiToken);
        }
        /** Fetch a fresh NapCat login QR SVG. */
        async qqLoginStart(accountId) {
            try {
                const client = await this.qqWebUi(accountId);
                const qr = await client.qrcode();
                const qrSvg = await QRCode.toString(qr.qrSvg, { type: 'svg', margin: 1, width: 240 });
                return { qrSvg };
            }
            catch (error) {
                fail(error);
            }
        }
        /** Long-poll NapCat login status for the settings page. */
        async qqLoginWait(accountId) {
            try {
                const client = await this.qqWebUi(accountId);
                return await waitForLogin(client);
            }
            catch (error) {
                fail(error);
            }
        }
        /** Add the dedicated reverse client to NapCat's OneBot config. */
        async qqOneClick(accountId) {
            try {
                const account = (await this.store.read()).accounts.find(value => value.id === accountId);
                if (account === undefined || account.channel !== 'qq')
                    throw new HoardingCalicoError('ACCOUNT_UNKNOWN', 'QQ 账号不存在');
                if (account.config.mode !== 'reverse') {
                    throw new HoardingCalicoError('CONFIG_INVALID', '当前是正向连接，不需要修改 NapCat 配置');
                }
                const client = await this.qqWebUi(accountId);
                const secrets = await this.credentials.read(accountId);
                const url = `ws://${account.config.host}:${String(account.config.port)}`;
                return await client.oneClick(url, secrets.accessToken ?? '');
            }
            catch (error) {
                fail(error);
            }
        }
        /** Resolve one inbound target for channel_reply. */
        async reply(args, signal) {
            const content = args.content.trim();
            if (content === '')
                return { ok: false, error: '回复正文为空' };
            const state = await this.store.read();
            const candidates = state.recentInbound.filter(entry => entry.channel === args.target.channel
                && entry.accountId === args.target.account
                && entry.conversation === args.target.conversation);
            const target = args.target.messageId === undefined
                ? [...candidates].sort((left, right) => right.at - left.at)[0]
                : candidates.find(entry => entry.messageId === args.target.messageId);
            if (target === undefined)
                return { ok: false, error: '回复目标不在最近入站消息中' };
            const account = state.accounts.find(value => value.id === args.target.account);
            if (account === undefined)
                return { ok: false, error: '账号不存在' };
            if (!account.enabled)
                return { ok: false, error: '账号已停用' };
            const runtime = this.runtimes.get(account.id);
            if (runtime === undefined)
                return { ok: false, error: '账号连接未就绪' };
            try {
                const receipt = await runtime.adapter.sendText({ ...args.target, messageId: target.messageId }, content, signal);
                return { ok: true, ...(receipt.messageId === undefined ? {} : { messageId: receipt.messageId }) };
            }
            catch (error) {
                return { ok: false, error: error instanceof Error ? error.message : String(error) };
            }
        }
    };
})();
export { HoardingCalico };
function randomId() {
    return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
//# sourceMappingURL=service.js.map