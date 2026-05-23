import { ExtensionError, ExtensionErrorCode } from './errors';
import type { ExtensionManifest } from './manifest';

function assertRequiredString(value: unknown, key: string): asserts value is string {
    if (typeof value !== 'string' || value.trim().length === 0) {
        throw new ExtensionError(ExtensionErrorCode.EXT_MANIFEST_MISSING_PROPERTY, `Missing required string property: ${key}`);
    }
}

/**
 * Validates extension manifest semantics for manifest version 1.
 * Throws {@link ExtensionError} when invalid.
 */
export function validateExtensionManifest(manifest: unknown): asserts manifest is ExtensionManifest {
    if (!manifest || typeof manifest !== 'object') {
        throw new ExtensionError(ExtensionErrorCode.EXT_MANIFEST_MISSING_PROPERTY, 'Manifest must be an object');
    }

    const candidate = manifest as Record<string, unknown>;

    if (candidate.manifestVersion !== 1) {
        throw new ExtensionError(ExtensionErrorCode.EXT_MANIFEST_INVALID_VERSION, 'manifestVersion must be 1');
    }

    assertRequiredString(candidate.id, 'id');
    assertRequiredString(candidate.name, 'name');
    assertRequiredString(candidate.version, 'version');
    assertRequiredString(candidate.license, 'license');

    if (!Array.isArray(candidate.blocks)) {
        throw new ExtensionError(ExtensionErrorCode.EXT_MANIFEST_MISSING_PROPERTY, 'blocks must be an array');
    }

    if (!Array.isArray(candidate.programmingLanguages)) {
        throw new ExtensionError(ExtensionErrorCode.EXT_MANIFEST_MISSING_PROPERTY, 'programmingLanguages must be an array');
    }

    const blockTypes = new Set<string>();
    for (const block of candidate.blocks) {
        if (!block || typeof block !== 'object') {
            throw new ExtensionError(ExtensionErrorCode.EXT_MANIFEST_MISSING_PROPERTY, 'blocks[] entries must be objects');
        }
        const blockRecord = block as Record<string, unknown>;
        assertRequiredString(blockRecord.type, 'blocks[].type');
        if (!Array.isArray(blockRecord.supportedLanguages) || blockRecord.supportedLanguages.length === 0) {
            throw new ExtensionError(ExtensionErrorCode.EXT_MANIFEST_MISSING_PROPERTY, 'blocks[].supportedLanguages must be a non-empty array');
        }
        if (blockTypes.has(blockRecord.type)) {
            throw new ExtensionError(ExtensionErrorCode.EXT_DUPLICATE_BLOCK_TYPE, `Duplicate block type: ${blockRecord.type}`);
        }
        blockTypes.add(blockRecord.type);
    }

    const languageNames = new Set<string>();
    for (const language of candidate.programmingLanguages) {
        if (!language || typeof language !== 'object') {
            throw new ExtensionError(ExtensionErrorCode.EXT_MANIFEST_MISSING_PROPERTY, 'programmingLanguages[] entries must be objects');
        }
        const languageRecord = language as Record<string, unknown>;
        assertRequiredString(languageRecord.name, 'programmingLanguages[].name');
        assertRequiredString(languageRecord.codeGenerator, 'programmingLanguages[].codeGenerator');
        if (languageNames.has(languageRecord.name)) {
            throw new ExtensionError(ExtensionErrorCode.EXT_DUPLICATE_GENERATOR_LANGUAGE, `Duplicate programming language: ${languageRecord.name}`);
        }
        languageNames.add(languageRecord.name);
    }

    for (const block of candidate.blocks as Array<Record<string, unknown>>) {
        for (const language of block.supportedLanguages as unknown[]) {
            if (typeof language !== 'string' || !languageNames.has(language)) {
                throw new ExtensionError(ExtensionErrorCode.EXT_UNKNOWN_LANGUAGE, `Unknown language '${String(language)}' in block '${String(block.type)}'`);
            }
        }
    }
}

/**
 * Validates generator handler coverage against required block types.
 */
export function validateGeneratorKey(
    codeGenerator: { forBlock?: Record<string, unknown> } | null | undefined,
    blockTypes: string[]
): void {
    const handlers = codeGenerator?.forBlock;
    if (!handlers || typeof handlers !== 'object') {
        throw new ExtensionError(ExtensionErrorCode.EXT_MISSING_GENERATOR_KEY, 'Generator does not expose forBlock handlers');
    }

    for (const blockType of blockTypes) {
        if (!(blockType in handlers) || typeof handlers[blockType] !== 'function') {
            throw new ExtensionError(
                ExtensionErrorCode.EXT_MISSING_GENERATOR_KEY,
                `Missing generator handler for block type: ${blockType}`
            );
        }
    }
}
