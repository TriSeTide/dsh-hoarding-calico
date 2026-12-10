/**
 * Shared platform-adapter contracts and bounded image download.
 *
 * @module @trisetide/hoarding-calico/platforms/base
 */
/** Image byte ceiling used by all platform downloads. */
export const IMAGE_MAX_BYTES = 8 * 1024 * 1024;
/** Download one image URL with protocol and type checks. */
export async function downloadImage(url, maxBytes, signal, allowHttp = false) {
    let parsed;
    try {
        parsed = new URL(url);
    }
    catch {
        throw new Error('图片地址不是合法 URL');
    }
    if (parsed.protocol !== 'https:' && !(allowHttp && parsed.protocol === 'http:')) {
        throw new Error('图片地址必须使用 HTTPS');
    }
    const timeout = AbortSignal.timeout(20_000);
    const response = await fetch(parsed, { signal: AbortSignal.any([signal, timeout]) });
    if (!response.ok)
        throw new Error(`图片下载失败: HTTP ${String(response.status)}`);
    const declared = Number(response.headers.get('content-length') ?? 0);
    if (Number.isFinite(declared) && declared > maxBytes)
        throw new Error(`图片超过 ${String(maxBytes)} 字节上限`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength === 0)
        throw new Error('图片内容为空');
    if (bytes.byteLength > maxBytes)
        throw new Error(`图片超过 ${String(maxBytes)} 字节上限`);
    const mediaType = response.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase();
    if (mediaType !== 'image/png' && mediaType !== 'image/jpeg' && mediaType !== 'image/webp' && mediaType !== 'image/gif') {
        throw new Error(`图片类型不受支持: ${mediaType ?? '未声明'}`);
    }
    return { mediaType, data: Buffer.from(bytes).toString('base64'), bytes: bytes.byteLength };
}
/** Make one status snapshot. */
export function statusOf(phase, detail, previous, extra = {}) {
    const lastInboundAt = extra.lastInboundAt ?? previous?.lastInboundAt;
    const selfId = extra.selfId ?? previous?.selfId;
    const qqLogin = extra.qqLogin ?? previous?.qqLogin;
    return {
        phase,
        ...(detail === undefined ? {} : { detail }),
        since: Date.now(),
        ...(lastInboundAt === undefined ? {} : { lastInboundAt }),
        ...(selfId === undefined ? {} : { selfId }),
        ...(qqLogin === undefined ? {} : { qqLogin }),
    };
}
/** Sleep with cancellation. */
export async function sleep(ms, signal) {
    await new Promise((resolve, reject) => {
        if (signal.aborted) {
            reject(new Error('aborted'));
            return;
        }
        const timer = setTimeout(resolve, ms);
        const onAbort = () => {
            clearTimeout(timer);
            reject(new Error('aborted'));
        };
        signal.addEventListener('abort', onAbort, { once: true });
    });
}
//# sourceMappingURL=base.js.map