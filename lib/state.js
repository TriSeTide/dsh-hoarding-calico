/**
 * Durable Hoarding-Calico state document.
 *
 * One JSON file under the plugin home. Writes are serialized and atomic. Secrets
 * are never accepted by this module; callers use `ctx.credentials` separately.
 *
 * @module @trisetide/hoarding-calico/state
 */
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { DEFAULT_MAX_DEDUPE, DEFAULT_MAX_DELIVERIES, DEFAULT_MAX_PENDING, DEFAULT_MAX_RECENT_CONVERSATIONS, DEFAULT_MAX_RECENT_INBOUND, STATE_VERSION, } from "./constants.js";
import { HoardingCalicoError } from "./errors.js";
const DEFAULT_LIMITS = {
    maxPending: DEFAULT_MAX_PENDING,
    maxDeliveries: DEFAULT_MAX_DELIVERIES,
    maxDedupe: DEFAULT_MAX_DEDUPE,
    maxRecentInbound: DEFAULT_MAX_RECENT_INBOUND,
    maxRecentConversations: DEFAULT_MAX_RECENT_CONVERSATIONS,
};
function emptyState() {
    return {
        version: STATE_VERSION,
        mode: 'standalone',
        accounts: [],
        subscriptions: [],
        cursors: {},
        pending: [],
        deliveries: [],
        dedupe: {},
        recentInbound: [],
        recentConversations: [],
        lastErrors: {},
    };
}
function cloneState(value) {
    return structuredClone(value);
}
function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function isArray(value) {
    return Array.isArray(value);
}
function validateState(value) {
    if (!isRecord(value) || value['version'] !== STATE_VERSION) {
        throw new HoardingCalicoError('STATE_INVALID', 'hoarding-calico state document has an unsupported version');
    }
    for (const key of ['accounts', 'subscriptions', 'pending', 'deliveries', 'recentInbound', 'recentConversations']) {
        if (!isArray(value[key]))
            throw new HoardingCalicoError('STATE_INVALID', `hoarding-calico state ${key} must be an array`);
    }
    if (value['mode'] !== 'standalone' && value['mode'] !== 'managed') {
        throw new HoardingCalicoError('STATE_INVALID', 'hoarding-calico state mode must be standalone or managed');
    }
    if (!isRecord(value['cursors']) || !isRecord(value['dedupe']) || !isRecord(value['lastErrors'])) {
        throw new HoardingCalicoError('STATE_INVALID', 'hoarding-calico state maps must be objects');
    }
    return value;
}
function trim(state, limits) {
    if (state.pending.length > limits.maxPending)
        state.pending = state.pending.slice(-limits.maxPending);
    if (state.deliveries.length > limits.maxDeliveries)
        state.deliveries = state.deliveries.slice(-limits.maxDeliveries);
    if (state.recentInbound.length > limits.maxRecentInbound)
        state.recentInbound = state.recentInbound.slice(-limits.maxRecentInbound);
    if (state.recentConversations.length > limits.maxRecentConversations) {
        state.recentConversations = state.recentConversations.slice(-limits.maxRecentConversations);
    }
    const dedupeEntries = Object.entries(state.dedupe);
    if (dedupeEntries.length > limits.maxDedupe) {
        dedupeEntries.sort((left, right) => left[1] - right[1]);
        state.dedupe = Object.fromEntries(dedupeEntries.slice(-limits.maxDedupe));
    }
}
/**
 * One serialized JSON document.
 */
export class HoardingCalicoStore {
    stateDir;
    limits;
    /** Resolves after the first disk read and directory creation. */
    ready;
    document = emptyState();
    queue = Promise.resolve();
    /**
     * @param stateDir - absolute plugin state directory.
     * @param limits - collection bounds; omitted uses documented defaults.
     */
    constructor(stateDir, limits = DEFAULT_LIMITS) {
        this.stateDir = stateDir;
        this.limits = limits;
        this.ready = this.open();
    }
    /** Absolute state file path. */
    get file() {
        return join(this.stateDir, 'hoarding-calico-state.json');
    }
    async open() {
        await mkdir(this.stateDir, { recursive: true, mode: 0o700 });
        try {
            const raw = await readFile(this.file, 'utf8');
            const parsed = JSON.parse(raw);
            this.document = validateState(parsed);
        }
        catch (error) {
            if (error.code !== 'ENOENT') {
                if (error instanceof HoardingCalicoError)
                    throw error;
                throw new HoardingCalicoError('STATE_INVALID', `cannot read hoarding-calico state: ${error instanceof Error ? error.message : String(error)}`);
            }
            this.document = emptyState();
            await this.write(this.document);
        }
        this.prune(Date.now());
    }
    async write(next) {
        const temporary = `${this.file}.${String(process.pid)}.${randomUUID()}.tmp`;
        await writeFile(temporary, `${JSON.stringify(next, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
        await rename(temporary, this.file);
    }
    /** Apply one serialized mutation and return the committed snapshot. */
    async mutate(mutator) {
        let committed;
        const task = this.queue.then(async () => {
            const draft = cloneState(this.document);
            mutator(draft);
            trim(draft, this.limits);
            await this.write(draft);
            this.document = draft;
            committed = structuredClone(draft);
        });
        this.queue = task.then(() => undefined, () => undefined);
        await task;
        if (committed === undefined)
            throw new HoardingCalicoError('STATE_INVALID', 'hoarding-calico state mutation did not commit');
        return committed;
    }
    /** Read a stable copy of the committed document. */
    async read() {
        await this.ready;
        return structuredClone(this.document);
    }
    /** Read one account by id. */
    async account(id) {
        const state = await this.read();
        return state.accounts.find(account => account.id === id);
    }
    /** Persist one account upsert. */
    async upsertAccount(account) {
        return await this.mutate((draft) => {
            const index = draft.accounts.findIndex(existing => existing.id === account.id);
            if (index === -1)
                draft.accounts.push(account);
            else
                draft.accounts[index] = account;
        });
    }
    /** Delete one account and its related subscriptions/recent state. */
    async deleteAccount(id) {
        return await this.mutate((draft) => {
            draft.accounts = draft.accounts.filter(account => account.id !== id);
            draft.subscriptions = draft.subscriptions.filter(subscription => subscription.accountId !== id);
            draft.recentInbound = draft.recentInbound.filter(entry => entry.accountId !== id);
            draft.recentConversations = draft.recentConversations.filter(entry => entry.accountId !== id);
            delete draft.lastErrors[id];
        });
    }
    /** Persist one subscription upsert. */
    async upsertSubscription(subscription) {
        return await this.mutate((draft) => {
            const index = draft.subscriptions.findIndex(existing => existing.id === subscription.id);
            if (index === -1)
                draft.subscriptions.push(subscription);
            else
                draft.subscriptions[index] = subscription;
        });
    }
    /** Delete one subscription. */
    async deleteSubscription(id) {
        return await this.mutate((draft) => {
            draft.subscriptions = draft.subscriptions.filter(subscription => subscription.id !== id);
        });
    }
    /** Set the persisted mode. */
    async setMode(mode) {
        return await this.mutate((draft) => { draft.mode = mode; });
    }
    /** Persist one cursor snapshot for a platform account. */
    async setCursor(accountId, cursor) {
        return await this.mutate((draft) => { draft.cursors[accountId] = cursor; });
    }
    /** Append one inbound record. */
    async addPending(record) {
        return await this.mutate((draft) => {
            if (!draft.pending.some(existing => existing.id === record.id))
                draft.pending.push(record);
        });
    }
    /** Remove one or more pending records. */
    async removePending(ids) {
        const wanted = new Set(ids);
        return await this.mutate((draft) => {
            draft.pending = draft.pending.filter(record => !wanted.has(record.id));
        });
    }
    /** Append one pending delivery. */
    async addDelivery(delivery) {
        return await this.mutate((draft) => {
            if (!draft.deliveries.some(existing => existing.id === delivery.id))
                draft.deliveries.push(delivery);
        });
    }
    /** Replace one pending delivery. */
    async updateDelivery(delivery) {
        return await this.mutate((draft) => {
            const index = draft.deliveries.findIndex(existing => existing.id === delivery.id);
            if (index === -1)
                draft.deliveries.push(delivery);
            else
                draft.deliveries[index] = delivery;
        });
    }
    /** Remove one delivery. */
    async removeDelivery(id) {
        return await this.mutate((draft) => {
            draft.deliveries = draft.deliveries.filter(delivery => delivery.id !== id);
        });
    }
    /** Mark a dedupe key at one epoch millisecond. */
    async rememberDedupe(key, at) {
        return await this.mutate((draft) => { draft.dedupe[key] = at; });
    }
    /** Whether a dedupe key is still inside its TTL. */
    async seen(key, ttlMs, now = Date.now()) {
        const state = await this.read();
        const at = state.dedupe[key];
        return at !== undefined && now - at <= ttlMs;
    }
    /** Remember one replyable inbound target. */
    async rememberRecentInbound(entry) {
        return await this.mutate((draft) => {
            const existing = draft.recentInbound.find(candidate => candidate.channel === entry.channel
                && candidate.accountId === entry.accountId
                && candidate.conversation === entry.conversation
                && candidate.messageId === entry.messageId);
            if (existing === undefined)
                draft.recentInbound.push(entry);
            else {
                const sessions = new Set([...existing.sessionIds, ...entry.sessionIds]);
                draft.recentInbound = draft.recentInbound.map(candidate => candidate === existing
                    ? { ...candidate, sessionIds: [...sessions], at: entry.at }
                    : candidate);
            }
        });
    }
    /** Remember one recent conversation shown in the settings page. */
    async rememberConversation(entry) {
        return await this.mutate((draft) => {
            const index = draft.recentConversations.findIndex(candidate => candidate.channel === entry.channel
                && candidate.accountId === entry.accountId
                && candidate.conversation === entry.conversation);
            if (index === -1)
                draft.recentConversations.push(entry);
            else
                draft.recentConversations[index] = entry;
        });
    }
    /** Record one account error without exposing secrets. */
    async setError(accountId, error) {
        return await this.mutate((draft) => {
            if (error === undefined)
                delete draft.lastErrors[accountId];
            else
                draft.lastErrors[accountId] = error;
        });
    }
    /** Remove expired pending records, recent targets, and dedupe entries. */
    prune(now = Date.now()) {
        const draft = cloneState(this.document);
        draft.pending = draft.pending.filter(record => record.expiresAt > now);
        draft.recentInbound = draft.recentInbound.filter(entry => now - entry.at <= 24 * 60 * 60_000);
        const dedupe = {};
        for (const [key, at] of Object.entries(draft.dedupe)) {
            if (now - at <= 24 * 60 * 60_000)
                dedupe[key] = at;
        }
        draft.dedupe = dedupe;
        this.document = draft;
    }
}
//# sourceMappingURL=state.js.map