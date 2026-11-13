/**
 * Stable validation and activation error codes for extension processing.
 */
export enum ExtensionErrorCode {
    /** The manifest file format is invalid or cannot be parsed as valid JSON. */
    EXT_MANIFEST_INVALID = 'EXT_MANIFEST_INVALID',
    /** The manifest version is unsupported. */
    EXT_MANIFEST_INVALID_VERSION = 'EXT_MANIFEST_INVALID_VERSION',
    /** Another extension with the same ID is already registered. */
    EXT_MANIFEST_DUPLICATE_ID = 'EXT_MANIFEST_DUPLICATE_ID',
    /** Manifest is missing a required property. */
    EXT_MANIFEST_MISSING_PROPERTY = 'EXT_MANIFEST_MISSING_PROPERTY',
    /** Extension defines a block type that collides with an existing block. */
    EXT_DUPLICATE_BLOCK_TYPE = 'EXT_DUPLICATE_BLOCK_TYPE',
    /** Extension claims generator support in manifest but is missing code handler. */
    EXT_MISSING_GENERATOR_KEY = 'EXT_MISSING_GENERATOR_KEY',
    /** Extension specifies an unsupported generator target language. */
    EXT_INVALID_GENERATOR_LANGUAGE = 'EXT_INVALID_GENERATOR_LANGUAGE',
    /** Extension registers a generator key multiple times. */
    EXT_DUPLICATE_GENERATOR_KEY = 'EXT_DUPLICATE_GENERATOR_KEY',
    /** Extension module object is invalid or not an object. */
    EXT_INVALID = 'EXT_INVALID',
    /** Extension module is missing a required property. */
    EXT_MISSING_PROPERTY = 'EXT_MISSING_PROPERTY',
    /** Extension module property is of an invalid type. */
    EXT_INVALID_PROPERTY = 'EXT_INVALID_PROPERTY'
}

/**
 * Typed error thrown during extension validation, loading, or runtime processing.
 */
export class ExtensionError extends Error {
    /** Error code used by tests and diagnostics. */
    readonly code: ExtensionErrorCode;

    /**
     * Initializes a new ExtensionError instance.
     *
     * @param code - The specific {@link ExtensionErrorCode}.
     * @param message - Human-readable error description.
     */
    constructor(code: ExtensionErrorCode, message: string) {
        super(message);
        this.name = 'ExtensionError';
        this.code = code;
    }
}

