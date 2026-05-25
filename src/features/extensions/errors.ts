/**
 * Stable validation and activation error codes for extension processing.
 */
export enum ExtensionErrorCode {
    EXT_MANIFEST_MISSING_PROPERTY = 'EXT_MANIFEST_MISSING_PROPERTY',
    EXT_MANIFEST_INVALID_VERSION = 'EXT_MANIFEST_INVALID_VERSION',
    EXT_MANIFEST_DUPLICATE_ID = 'EXT_MANIFEST_DUPLICATE_ID',
    EXT_DUPLICATE_BLOCK_TYPE = 'EXT_DUPLICATE_BLOCK_TYPE',
    EXT_UNKNOWN_LANGUAGE = 'EXT_UNKNOWN_LANGUAGE',
    EXT_MISSING_GENERATOR_KEY = 'EXT_MISSING_GENERATOR_KEY',
    EXT_INVALID_GENERATOR_LANGUAGE = 'EXT_INVALID_GENERATOR_LANGUAGE',
    EXT_MANIFEST_INVALID = 'EXT_MANIFEST_INVALID',
    EXT_INVALID = 'EXT_INVALID',
    EXT_MISSING_PROPERTY = 'EXT_MISSING_PROPERTY',
    EXT_INVALID_PROPERTY = 'EXT_INVALID_PROPERTY',
    EXT_DUPLICATE_GENERATOR_KEY = 'EXT_DUPLICATE_GENERATOR_KEY',
}

/**
 * Typed extension processing error.
 */
export class ExtensionError extends Error {
    /** Error code used by tests and diagnostics. */
    readonly code: ExtensionErrorCode;

    constructor(code: ExtensionErrorCode, message: string) {
        super(message);
        this.name = 'ExtensionError';
        this.code = code;
    }
}
