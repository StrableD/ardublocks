import { ExtensionError, ExtensionErrorCode } from '../errors';
import type { ExtensionManifest } from '../manifest';
import type { Extension } from '../sdk';

function unwrapExtensionModule(module: unknown): Record<string, unknown> {
    if (!module || typeof module !== 'object') {
        throw new ExtensionError(ExtensionErrorCode.EXT_INVALID, 'Extension must be an object');
    }

    const candidate = module as Record<string, unknown>;
    const defaultExport = candidate.default;
    if (defaultExport && typeof defaultExport === 'object') {
        return defaultExport as Record<string, unknown>;
    }

    return candidate;
}

function assertRequiredString(value: unknown, key: string): asserts value is string {
    if (typeof value !== 'string' || value.trim().length === 0) {
        throw new ExtensionError(ExtensionErrorCode.EXT_MANIFEST_MISSING_PROPERTY, `Missing required string property: ${key}`);
    }
}

/**
 * Validates extension manifest semantics for manifest version 1.
 *
 * @param manifest - The raw candidate manifest object to validate.
 * @throws {@link ExtensionError} when manifest structure or required fields are invalid.
 */
export function validateExtensionManifest(manifest: unknown): asserts manifest is ExtensionManifest {
    if (!manifest || typeof manifest !== 'object') {
        throw new ExtensionError(ExtensionErrorCode.EXT_MANIFEST_INVALID, 'Manifest must be an object');
    }

    const candidate = manifest as Record<string, unknown>;

    if (candidate.manifestVersion !== 1) {
        throw new ExtensionError(ExtensionErrorCode.EXT_MANIFEST_INVALID_VERSION, 'manifestVersion must be 1');
    }

    assertRequiredString(candidate.id, 'id');
    assertRequiredString(candidate.name, 'name');
    assertRequiredString(candidate.version, 'version');
    assertRequiredString(candidate.license, 'license');
    assertRequiredString(candidate.entry, 'entry');

    if (!candidate.contributions || typeof candidate.contributions !== 'object') {
        throw new ExtensionError(ExtensionErrorCode.EXT_MANIFEST_MISSING_PROPERTY, 'Contributions must be present');
    }

    const contribute = candidate.contributions as Record<string, unknown>;

    if (contribute.blocks === null || contribute.blocks === undefined || typeof contribute.blocks !== 'boolean') {
        throw new ExtensionError(
            ExtensionErrorCode.EXT_MANIFEST_MISSING_PROPERTY,
            `Contributes must have a boolean blocks property${contribute.blocks ? ` not ${contribute.blocks}` : ''}`
        );
    }

    if (contribute.toolbox === null || contribute.toolbox === undefined || typeof contribute.toolbox !== 'boolean') {
        throw new ExtensionError(
            ExtensionErrorCode.EXT_MANIFEST_MISSING_PROPERTY,
            `Contributes must have a boolean toolbox property${contribute.toolbox ? ` not ${contribute.toolbox}` : ''}`
        );
    }

    if (!contribute.generators || !Array.isArray(contribute.generators)) {
        throw new ExtensionError(
            ExtensionErrorCode.EXT_MANIFEST_MISSING_PROPERTY,
            `Contributes must have an array generators property${contribute.generators ? ` not ${contribute.generators}` : ''}`
        );
    }

    if (contribute.generators.some(p => typeof p !== 'string')) {
        throw new ExtensionError(ExtensionErrorCode.EXT_INVALID_GENERATOR_LANGUAGE, 'The provided generator language is currently not supported');
    }
}

/**
 * Validates a loaded extension module's exports against its declared manifest contributions.
 *
 * @param module - The loaded extension module (default export or namespace export).
 * @param manifest - The extension manifest declaring expected contributions.
 * @throws {@link ExtensionError} if the module structure does not conform to the {@link Extension} interface or declared contributions.
 */
export function validateExtensionModule(module: unknown, manifest: ExtensionManifest): asserts module is Extension {
    const candidate = unwrapExtensionModule(module);

    if (!candidate.contributes || typeof candidate.contributes !== 'object') {
        throw new ExtensionError(ExtensionErrorCode.EXT_MISSING_PROPERTY, 'Extension needs to have contributes property');
    }

    const contributes = candidate.contributes as Record<string, unknown>;

    if (manifest.contributions.blocks && (!contributes.blocks || typeof contributes.blocks !== 'object')) {
        throw new ExtensionError(ExtensionErrorCode.EXT_MISSING_PROPERTY, 'The extension needs to contribute a blocks object');
    }

    if (manifest.contributions.toolbox && (!contributes.toolbox || typeof contributes.toolbox !== 'object')) {
        throw new ExtensionError(ExtensionErrorCode.EXT_MISSING_PROPERTY, 'The extension needs to contribute a toolbox property');
    }

    if (manifest.contributions.generators && manifest.contributions.generators.length > 0 && (!contributes.generator || typeof contributes.generator !== 'object')) {
        throw new ExtensionError(ExtensionErrorCode.EXT_MISSING_PROPERTY, 'The extension needs to contribute a generator property');
    }

    const generator = contributes.generator as Record<string, unknown>;
    for (const language of manifest.contributions.generators) {
        if (!generator[language] || typeof generator[language] !== 'object') {
            throw new ExtensionError(ExtensionErrorCode.EXT_MISSING_GENERATOR_KEY, `The generator is missing the defined language '${language}'`);
        }
    }

    if (candidate.activate && typeof candidate.activate !== 'function') {
        throw new ExtensionError(ExtensionErrorCode.EXT_INVALID_PROPERTY, 'The activate property has to be a function');
    }

    if (candidate.deactivate && typeof candidate.deactivate !== 'function') {
        throw new ExtensionError(ExtensionErrorCode.EXT_INVALID_PROPERTY, 'The deactivate property has to be a function');
    }
}
