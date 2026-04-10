/**
 * The error codes for the extension system.
 * These codes are defined in the specification and are used to identify specific errors that can occur during the loading and activation of extensions.
 * Each error code has a default message that will be used to further explain the error for developers.
 * An additional message can be provided when throwing the error to give more context about the specific error that occurred.
 */
export enum ExtensionErrorCode {
    MissingManifestProperty = 'EXT_MANIFEST_MISSING_PROPERTY',
    InvalidManifestVersion = 'EXT_MANIFEST_INVALID_VERSION',
    DuplicateID = 'EXT_MANIFEST_DUPLICATE_ID',
    DuplicateBlockType = `EXT_MANIFEST_DUPLICATE_BLOCK_TYPE`,
    UnknownLanguage = 'EXT_UNKNOWN_LANGUAGE',
    MissingGeneratorKey = 'EXT_MISSING_GENERATOR_KEY',
    DuplicateGeneratorLanguage = 'EXT_DUPLICATE_GENERATOR_LANGUAGE',
    UnknownProperty = 'EXT_UNKNOWN_PROPERTY',
    InvalidActivationTransition = 'EXT_INVALID_ACTIVATION_TRANSITION'
}

/**
 * The default messages for each error code.
 * These messages provide a general explanation of the error that occurred.
 * The primary purpose of these messages is to give developers a better understanding of what went wrong when an error is thrown, without needing to look up the error code in the specification.
 */
const defaultMessages: Record<ExtensionErrorCode, string> = {
    [ExtensionErrorCode.MissingManifestProperty]: 'Manifest is missing required property.',
    [ExtensionErrorCode.InvalidManifestVersion]: 'Manifest has an invalid version.',
    [ExtensionErrorCode.DuplicateID]: 'An extension with the same ID is already registered.',
    [ExtensionErrorCode.DuplicateBlockType]: 'The manifest contains a duplicate block type.',
    [ExtensionErrorCode.UnknownLanguage]: 'The specified language in the manifest is not supported.',
    [ExtensionErrorCode.MissingGeneratorKey]: 'The manifest is missing a generator key for the specified language.',
    [ExtensionErrorCode.DuplicateGeneratorLanguage]: 'The manifest contains a duplicate generator language.',
    [ExtensionErrorCode.UnknownProperty]: 'The manifest contains an unknown property that is not recognized.',
    [ExtensionErrorCode.InvalidActivationTransition]: 'The requested activation transition is not valid.'
};

/**
 * The ExtensionError class extends the built-in Error class to include an error code from the ExtensionErrorCode enum.
 * This class is used to throw errors that occur during the loading and activation of extensions, providing both a specific error code and a message that can be used for debugging.
 * This class includes the default message for the error code in the default string output.
 * This should only be used in the backend and for developers. The error messages should not be shown to users, as they are not user-friendly and are meant for debugging purposes only.
 */
export class ExtensionError extends Error {
    code: ExtensionErrorCode;

    constructor(code: ExtensionErrorCode, message?: string) {
        const newMessage = defaultMessages[code] + (message ? ' - ' + message : '');
        super(newMessage);
        this.code = code;
        Object.setPrototypeOf(this, ExtensionError.prototype);
    }

    get [Symbol.toStringTag]() {
        return 'ExtensionError';
    }

    toString() {
        return 'ExtensionError ' + this.code + ': ' + this.message;
    }
}
