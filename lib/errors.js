/**
 * Typed Host failures of the Hoarding-Calico plugin.
 *
 * @module @trisetide/hoarding-calico/errors
 */
/** A refusal with a stable code and optional JSON details. */
export class HoardingCalicoError extends Error {
    code;
    details;
    /**
     * @param code - stable error code.
     * @param message - user-facing explanation.
     * @param details - optional structured details.
     */
    constructor(code, message, details) {
        super(message);
        this.code = code;
        this.details = details;
        this.name = 'HoardingCalicoError';
    }
}
//# sourceMappingURL=errors.js.map