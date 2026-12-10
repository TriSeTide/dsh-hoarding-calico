/**
 * Typed Host failures of the Hoarding-Calico plugin.
 *
 * @module @trisetide/hoarding-calico/errors
 */
/** Stable error codes carried over the Remote channel. */
export type HoardingCalicoErrorCode = 'MANAGER_UNAVAILABLE' | 'ACCOUNT_UNKNOWN' | 'ACCOUNT_DUPLICATE' | 'ACCOUNT_INVALID' | 'CONFIG_INVALID' | 'CREDENTIAL_MISSING' | 'MODE_SWITCH_PENDING' | 'SUBSCRIPTION_UNKNOWN' | 'SESSION_UNKNOWN' | 'PLATFORM_CONNECT_FAILED' | 'PLATFORM_AUTH_FAILED' | 'PLATFORM_RATE_LIMITED' | 'MESSAGE_TOO_LARGE' | 'ATTACHMENT_FAILED' | 'QQ_WEBUI_UNAVAILABLE' | 'QQ_NOT_LOGGED_IN' | 'REPLY_TARGET_UNKNOWN' | 'REPLY_TARGET_DISABLED' | 'REPLY_CONTENT_EMPTY' | 'REPLY_DELIVERY_UNKNOWN' | 'STATE_INVALID';
/** A refusal with a stable code and optional JSON details. */
export declare class HoardingCalicoError extends Error {
    readonly code: HoardingCalicoErrorCode;
    readonly details?: Readonly<Record<string, unknown>> | undefined;
    /**
     * @param code - stable error code.
     * @param message - user-facing explanation.
     * @param details - optional structured details.
     */
    constructor(code: HoardingCalicoErrorCode, message: string, details?: Readonly<Record<string, unknown>> | undefined);
}
declare module '@deepseek-ai/dsh-typert-protocol' {
    interface RemoteErrorDetailsMap {
        'hoardingCalico/MANAGER_UNAVAILABLE': Readonly<Record<string, unknown>> | undefined;
        'hoardingCalico/ACCOUNT_UNKNOWN': Readonly<Record<string, unknown>> | undefined;
        'hoardingCalico/ACCOUNT_DUPLICATE': Readonly<Record<string, unknown>> | undefined;
        'hoardingCalico/ACCOUNT_INVALID': Readonly<Record<string, unknown>> | undefined;
        'hoardingCalico/CONFIG_INVALID': Readonly<Record<string, unknown>> | undefined;
        'hoardingCalico/CREDENTIAL_MISSING': Readonly<Record<string, unknown>> | undefined;
        'hoardingCalico/MODE_SWITCH_PENDING': Readonly<Record<string, unknown>> | undefined;
        'hoardingCalico/SUBSCRIPTION_UNKNOWN': Readonly<Record<string, unknown>> | undefined;
        'hoardingCalico/SESSION_UNKNOWN': Readonly<Record<string, unknown>> | undefined;
        'hoardingCalico/PLATFORM_CONNECT_FAILED': Readonly<Record<string, unknown>> | undefined;
        'hoardingCalico/PLATFORM_AUTH_FAILED': Readonly<Record<string, unknown>> | undefined;
        'hoardingCalico/PLATFORM_RATE_LIMITED': Readonly<Record<string, unknown>> | undefined;
        'hoardingCalico/MESSAGE_TOO_LARGE': Readonly<Record<string, unknown>> | undefined;
        'hoardingCalico/ATTACHMENT_FAILED': Readonly<Record<string, unknown>> | undefined;
        'hoardingCalico/QQ_WEBUI_UNAVAILABLE': Readonly<Record<string, unknown>> | undefined;
        'hoardingCalico/QQ_NOT_LOGGED_IN': Readonly<Record<string, unknown>> | undefined;
        'hoardingCalico/REPLY_TARGET_UNKNOWN': Readonly<Record<string, unknown>> | undefined;
        'hoardingCalico/REPLY_TARGET_DISABLED': Readonly<Record<string, unknown>> | undefined;
        'hoardingCalico/REPLY_CONTENT_EMPTY': Readonly<Record<string, unknown>> | undefined;
        'hoardingCalico/REPLY_DELIVERY_UNKNOWN': Readonly<Record<string, unknown>> | undefined;
        'hoardingCalico/STATE_INVALID': Readonly<Record<string, unknown>> | undefined;
    }
}
//# sourceMappingURL=errors.d.ts.map