/**
 * NapCat WebUI client, local discovery, and one-click OneBot configuration.
 *
 * @module @trisetide/hoarding-calico/platforms/qq-webui
 */
import { createHash } from 'node:crypto';
import { readdir, readFile, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { HoardingCalicoError } from "../errors.js";
function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function text(value) {
    return typeof value === 'string' ? value : '';
}
function number(value, fallback) {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}
function hash(value) {
    return createHash('sha256').update(value).digest('hex').slice(0, 12);
}
function webuiUrlOf(config) {
    const port = number(config.port, 6099);
    return `http://127.0.0.1:${String(port)}`;
}
function clientsOf(config) {
    const list = config.network?.websocketClients;
    if (!Array.isArray(list))
        return [];
    return list.filter(isRecord).map((entry) => ({
        name: text(entry['name']),
        url: text(entry['url']),
        enabled: entry['enable'] === true,
    })).filter(entry => entry.name !== '');
}
function serversOf(config) {
    const list = config.network?.websocketServers;
    if (!Array.isArray(list))
        return [];
    return list.filter(isRecord).map((entry) => ({
        name: text(entry['name']),
        host: text(entry['host']) || '0.0.0.0',
        port: number(entry['port'], 0),
        enabled: entry['enable'] === true,
    })).filter(entry => entry.name !== '');
}
/** Candidate directories that commonly hold NapCat's `webui.json`. */
export function napCatCandidatePaths() {
    const candidates = new Set();
    const envPath = process.env['NAPCAT_CONFIG_DIR'];
    if (envPath !== undefined && envPath.trim() !== '')
        candidates.add(resolve(envPath));
    const home = homedir();
    for (const suffix of [
        ['napcat', 'config'],
        ['NapCat', 'config'],
        ['.napcat', 'config'],
        ['Documents', 'NapCat', 'config'],
        ['AppData', 'Roaming', 'NapCat', 'config'],
        ['AppData', 'Local', 'NapCat', 'config'],
    ])
        candidates.add(join(home, ...suffix));
    for (const path of ['/app/napcat/config', '/opt/napcat/config', 'C:\\NapCat\\config'])
        candidates.add(path);
    const appData = process.env['APPDATA'];
    if (appData !== undefined && appData.trim() !== '')
        candidates.add(join(appData, 'NapCat', 'config'));
    return [...candidates];
}
/** Read one discovered NapCat config directory. */
export async function readNapCatInstance(configDir) {
    const webuiPath = join(configDir, 'webui.json');
    let webui;
    try {
        webui = JSON.parse(await readFile(webuiPath, 'utf8'));
    }
    catch {
        return undefined;
    }
    let oneBot = {};
    let qq;
    try {
        const files = await readdir(configDir);
        const candidates = files.filter(name => /^onebot11_.*\.json$/u.test(name)).sort();
        const chosen = candidates[0] ?? 'onebot11.json';
        oneBot = JSON.parse(await readFile(join(configDir, chosen), 'utf8'));
        const match = /^onebot11_(.+)\.json$/u.exec(chosen);
        qq = match?.[1];
    }
    catch {
        oneBot = {};
    }
    return {
        id: hash(resolve(configDir)),
        configDir: resolve(configDir),
        webuiUrl: webuiUrlOf(webui),
        tokenAvailable: text(webui.token) !== '',
        ...(qq === undefined && text(webui.autoLoginAccount) === '' ? {} : { qq: qq ?? text(webui.autoLoginAccount) }),
        oneBotClients: clientsOf(oneBot),
        oneBotServers: serversOf(oneBot),
    };
}
/** Scan the common local NapCat config directories. */
export async function discoverNapCat() {
    const instances = [];
    const scanned = [];
    for (const path of napCatCandidatePaths()) {
        scanned.push(path);
        try {
            const info = await stat(path);
            if (!info.isDirectory())
                continue;
        }
        catch {
            continue;
        }
        const instance = await readNapCatInstance(path);
        if (instance !== undefined)
            instances.push(instance);
    }
    return { instances, scannedPaths: scanned };
}
/** Read the WebUI token from one discovered config directory. */
export async function readNapCatToken(configDir) {
    const raw = JSON.parse(await readFile(join(configDir, 'webui.json'), 'utf8'));
    const token = text(raw.token);
    if (token === '')
        throw new HoardingCalicoError('QQ_WEBUI_UNAVAILABLE', 'NapCat WebUI token 为空');
    return token;
}
/** One NapCat WebUI session. */
export class NapCatWebUi {
    baseUrl;
    token;
    fetchImpl;
    credential = '';
    credentialUntil = 0;
    /**
     * @param baseUrl - `http://127.0.0.1:6099` style URL.
     * @param token - WebUI token, never logged.
     * @param fetchImpl - HTTP implementation for tests.
     */
    constructor(baseUrl, token, fetchImpl = fetch) {
        this.baseUrl = baseUrl;
        this.token = token;
        this.fetchImpl = fetchImpl;
    }
    async request(path, body, auth = true) {
        const headers = { 'content-type': 'application/json' };
        if (auth)
            headers['authorization'] = `Bearer ${await this.credentialOf()}`;
        const response = await this.fetchImpl(`${this.baseUrl.replace(/\/+$/u, '')}${path}`, {
            method: 'POST',
            headers,
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(20_000),
        });
        const payload = await response.json();
        const data = isRecord(payload) ? payload : {};
        const code = Number(data['code'] ?? 0);
        if (!response.ok || code !== 0) {
            throw new HoardingCalicoError('QQ_WEBUI_UNAVAILABLE', text(data['message']) || `NapCat WebUI 请求失败: HTTP ${String(response.status)}`);
        }
        return data;
    }
    async credentialOf() {
        if (this.credential !== '' && Date.now() < this.credentialUntil)
            return this.credential;
        const hash = createHash('sha256').update(`${this.token}.napcat`).digest('hex');
        const data = await this.request('/api/auth/login', { hash }, false);
        const nested = isRecord(data['data']) ? data['data'] : {};
        const credential = text(nested['Credential']);
        if (credential === '')
            throw new HoardingCalicoError('QQ_WEBUI_UNAVAILABLE', 'NapCat WebUI 登录没有返回 Credential');
        this.credential = credential;
        this.credentialUntil = Date.now() + 30 * 60_000;
        return credential;
    }
    /** Request a fresh login QR code URL. */
    async qrcode() {
        try {
            await this.request('/api/QQLogin/RefreshQRcode', {});
        }
        catch {
            // Older NapCat builds do not expose RefreshQRcode; Get is still authoritative.
        }
        const data = await this.request('/api/QQLogin/GetQQLoginQrcode', {});
        const nested = isRecord(data['data']) ? data['data'] : {};
        const qrcode = text(nested['qrcode']);
        if (qrcode === '')
            throw new HoardingCalicoError('QQ_WEBUI_UNAVAILABLE', 'NapCat 没有返回二维码');
        return { qrSvg: qrcode };
    }
    /** Read the current login status. */
    async status() {
        const data = await this.request('/api/QQLogin/CheckLoginStatus', {});
        const nested = isRecord(data['data']) ? data['data'] : {};
        const loginError = text(nested['loginError']);
        return {
            isLogin: nested['isLogin'] === true,
            isOffline: nested['isOffline'] === true,
            ...(loginError === '' ? {} : { loginError }),
        };
    }
    /** Read the logged-in QQ identity. */
    async info() {
        const data = await this.request('/api/QQLogin/GetQQLoginInfo', {});
        const nested = isRecord(data['data']) ? data['data'] : {};
        return { uid: text(nested['uid']), uin: text(nested['uin']), nick: text(nested['nick']) };
    }
    /** Read the current OneBot configuration. */
    async getConfig() {
        const data = await this.request('/api/OB11Config/GetConfig', {});
        const nested = isRecord(data['data']) ? data['data'] : data;
        return nested;
    }
    /** Write one OneBot configuration. */
    async setConfig(config) {
        await this.request('/api/OB11Config/SetConfig', { config: JSON.stringify(config) });
    }
    /**
     * Add or update the dedicated reverse client in NapCat's OneBot config.
     * @param clientUrl - URL NapCat should dial, such as `ws://127.0.0.1:8098`.
     * @param token - optional OneBot access token.
     * @param name - client entry name.
     */
    async oneClick(clientUrl, token, name = 'elyh-hoarding-calico') {
        const config = await this.getConfig();
        const network = isRecord(config.network) ? config.network : {};
        const clients = Array.isArray(network.websocketClients) ? network.websocketClients.filter(isRecord) : [];
        const existing = clients.find(entry => text(entry['name']) === name);
        const entry = {
            ...(existing ?? {}),
            name,
            enable: true,
            url: clientUrl,
            reportSelfMessage: false,
            messagePostFormat: 'array',
            token,
            debug: false,
            heartInterval: 30_000,
            reconnectInterval: 3_000,
        };
        const nextClients = existing === undefined ? [...clients, entry] : clients.map(value => value === existing ? entry : value);
        const next = { ...config, network: { ...network, websocketClients: nextClients } };
        await this.setConfig(next);
        const check = await this.getConfig();
        const ok = clientsOf(check).some(value => value.name === name && value.url === clientUrl && value.enabled);
        return {
            ok,
            detail: ok ? 'NapCat 已接入 elyh-hoarding-calico' : '写入后回读未找到 elyh-hoarding-calico 条目',
            clientName: name,
        };
    }
}
/** Wait for one login status transition; used by the settings page long-poll endpoint. */
export async function waitForLogin(client, timeoutMs = 20_000) {
    const deadline = Date.now() + timeoutMs;
    let last;
    while (Date.now() < deadline) {
        try {
            last = await client.status();
        }
        catch (error) {
            return { status: 'error', detail: error instanceof Error ? error.message : String(error) };
        }
        if (last.isLogin)
            return { status: 'confirmed', qqLogin: last };
        await new Promise((resolve) => setTimeout(resolve, 1_500));
    }
    if (last?.loginError?.includes('过期') === true)
        return { status: 'expired', detail: last.loginError, ...(last === undefined ? {} : { qqLogin: last }) };
    return { status: 'waiting', ...(last === undefined ? {} : { qqLogin: last }) };
}
//# sourceMappingURL=qq-webui.js.map