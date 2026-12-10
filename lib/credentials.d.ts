/**
 * Credential-record access for Hoarding-Calico accounts.
 *
 * Records use the plugin scope and the account id as the addressing unit; the
 * payload is owner-defined JSON. No secret is ever written to the state file or
 * returned to the Client.
 *
 * @module @trisetide/hoarding-calico/credentials
 */
import type { Context } from '@deepseek-ai/cordis';
import type { CredentialKey } from '@deepseek-ai/dsh-credentials/types';
/** Owner-defined payload of one account credential record. */
export interface HoardingCalicoSecrets {
    readonly appSecret?: string;
    readonly botToken?: string;
    readonly accessToken?: string;
    readonly webuiToken?: string;
}
/** One account's secret reader/writer. */
export declare class HoardingCalicoCredentials {
    private readonly ctx;
    /**
     * @param ctx - Host context carrying `credentials`.
     */
    constructor(ctx: Context);
    private port;
    /** Credential key for one account. */
    key(accountId: string): CredentialKey;
    /** Read one account's secrets; absent or malformed payloads read as empty. */
    read(accountId: string): Promise<HoardingCalicoSecrets>;
    /** Whether a record exists and is configured. */
    has(accountId: string): Promise<boolean>;
    /** Replace one account's payload. Empty values are omitted. */
    save(accountId: string, secrets: HoardingCalicoSecrets): Promise<void>;
    /** Remove one account's record. */
    clear(accountId: string): Promise<void>;
}
//# sourceMappingURL=credentials.d.ts.map