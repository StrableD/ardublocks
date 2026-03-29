export enum ExtensionErrorCode {
    MissingManifestProperty = 'EXT_MANIFEST_MISSING_PROPERTY',
    InvalidManifestVersion = 'EXT_MANIFEST_INVALID_VERSION',
    DuplicateID = 'EXT_MANIFEST_DUPLICATE_ID',
    DuplicateBlockType = `EXT_MANIFEST_DUPLICATE_BLOCK_TYPE`,
    UnknownLanguage = 'EXT_UNKNOWN_LANGUAGE',
    MissingGeneratorKey = 'EXT_MISSING_GENERATOR_KEY',
    DuplicateGeneratorLanguage = 'EXT_DUPLICATE_GENERATOR_LANGUAGE',
    UnknownProperty = 'EXT_UNKNOWN_PROPERTY',
    InvalidActivationTransition = "EXT_INVALID_ACTIVATION_TRANSITION"
}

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
