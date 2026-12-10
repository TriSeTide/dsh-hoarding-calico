/**
 * NapCat WebUI client, local discovery, and one-click OneBot configuration.
 *
 * @module @trisetide/hoarding-calico/platforms/qq-webui
 */
import type { NapCatDiscovery, NapCatInstance, QqLoginStart, QqLoginStatus, QqLoginWait, QqOneClickResult } from '../types.ts';
interface OneBotNetwork {
    websocketClients?: unknown;
    websocketServers?: unknown;
}
interface OneBotConfig {
    network?: OneBotNetwork;
    [key: string]: unknown;
}
/** Candidate directories that commonly hold NapCat's `webui.json`. */
export declare function napCatCandidatePaths(): string[];
/** Read one discovered NapCat config directory. */
export declare function readNapCatInstance(configDir: string): Promise<NapCatInstance | undefined>;
/** Scan the common local NapCat config directories. */
export declare function discoverNapCat(): Promise<NapCatDiscovery>;
/** Read the WebUI token from one discovered config directory. */
export declare function readNapCatToken(configDir: string): Promise<string>;
/** One NapCat WebUI session. */
export declare class NapCatWebUi {
    private readonly baseUrl;
    private readonly token;
    private readonly fetchImpl;
    private credential;
    private credentialUntil;
    /**
     * @param baseUrl - `http://127.0.0.1:6099` style URL.
     * @param token - WebUI token, never logged.
     * @param fetchImpl - HTTP implementation for tests.
     */
    constructor(baseUrl: string, token: string, fetchImpl?: typeof fetch);
    private request;
    private credentialOf;
    /** Request a fresh login QR code URL. */
    qrcode(): Promise<QqLoginStart>;
    /** Read the current login status. */
    status(): Promise<QqLoginStatus>;
    /** Read the logged-in QQ identity. */
    info(): Promise<{
        uid: string;
        uin: string;
        nick: string;
    }>;
    /** Read the current OneBot configuration. */
    getConfig(): Promise<OneBotConfig>;
    /** Write one OneBot configuration. */
    setConfig(config: OneBotConfig): Promise<void>;
    /**
     * Add or update the dedicated reverse client in NapCat's OneBot config.
     * @param clientUrl - URL NapCat should dial, such as `ws://127.0.0.1:8098`.
     * @param token - optional OneBot access token.
     * @param name - client entry name.
     */
    oneClick(clientUrl: string, token: string, name?: string): Promise<QqOneClickResult>;
}
/** Wait for one login status transition; used by the settings page long-poll endpoint. */
export declare function waitForLogin(client: NapCatWebUi, timeoutMs?: number): Promise<QqLoginWait>;
export {};
//# sourceMappingURL=qq-webui.d.ts.map