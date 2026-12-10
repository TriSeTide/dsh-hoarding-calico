/**
 * Credential-record access for Hoarding-Calico accounts.
 *
 * Records use the plugin scope and the account id as the addressing unit; the
 * payload is owner-defined JSON. No secret is ever written to the state file or
 * returned to the Client.
 *
 * @module @trisetide/hoarding-calico/credentials
 */
import { credentialKey } from '@deepseek-ai/dsh-credentials';
import { CREDENTIAL_SCOPE } from "./constants.js";
import { HoardingCalicoError } from "./errors.js";
function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function text(value) {
    return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
}
function parseSecrets(payload) {
    if (!isRecord(payload))
        return {};
    const appSecret = text(payload['appSecret']);
    const botToken = text(payload['botToken']);
    const accessToken = text(payload['accessToken']);
    const webuiToken = text(payload['webuiToken']);
    return {
        ...(appSecret === undefined ? {} : { appSecret }),
        ...(botToken === undefined ? {} : { botToken }),
        ...(accessToken === undefined ? {} : { accessToken }),
        ...(webuiToken === undefined ? {} : { webuiToken }),
    };
}
/** One account's secret reader/writer. */
export class HoardingCalicoCredentials {
    ctx;
    /**
     * @param ctx - Host context carrying `credentials`.
     */
    constructor(ctx) {
        this.ctx = ctx;
    }
    port() {
        const credentials = this.ctx.get('credentials');
        if (credentials === undefined) {
            throw new HoardingCalicoError('CREDENTIAL_MISSING', 'credentials service is not available');
        }
        return credentials;
    }
    /** Credential key for one account. */
    key(accountId) {
        return credentialKey(CREDENTIAL_SCOPE, accountId);
    }
    /** Read one account's secrets; absent or malformed payloads read as empty. */
    async read(accountId) {
        const record = await this.port().readRecord(this.key(accountId));
        if (record === undefined || record.kind !== 'grant')
            return {};
        return parseSecrets(record.payload);
    }
    /** Whether a record exists and is configured. */
    async has(accountId) {
        try {
            const info = await this.port().describeRecord(this.key(accountId));
            return info.configured;
        }
        catch {
            return false;
        }
    }
    /** Replace one account's payload. Empty values are omitted. */
    async save(accountId, secrets) {
        const clean = (value) => value === undefined || value.trim() === '' ? undefined : value;
        const appSecret = clean(secrets.appSecret);
        const botToken = clean(secrets.botToken);
        const accessToken = clean(secrets.accessToken);
        const webuiToken = clean(secrets.webuiToken);
        const payload = {
            ...(appSecret === undefined ? {} : { appSecret }),
            ...(botToken === undefined ? {} : { botToken }),
            ...(accessToken === undefined ? {} : { accessToken }),
            ...(webuiToken === undefined ? {} : { webuiToken }),
        };
        if (Object.keys(payload).length === 0) {
            await this.clear(accountId);
            return;
        }
        await this.port().modifyRecord(this.key(accountId), async () => ({ kind: 'grant', payload }));
    }
    /** Remove one account's record. */
    async clear(accountId) {
        await this.port().deleteRecord(this.key(accountId));
    }
}
//# sourceMappingURL=credentials.js.map