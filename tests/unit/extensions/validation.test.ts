import { ExtensionErrorCode } from '@/features/extensions/errors';
import { validateExtensionManifest, validateGeneratorKey } from '@/features/extensions/backend/validation';

function expectExtensionError(fn: () => void, code: ExtensionErrorCode) {
    try {
        fn();
        throw new Error('Expected validation to throw');
    } catch (error) {
        expect(error).toHaveProperty('code', code);
    }
}

describe('extension validation', () => {
    const manifest = {
        manifestVersion: 1,
        id: 'ext.sample',
        name: 'Sample Extension',
        version: '1.0.0',
        license: 'MIT',
        blocks: [{ type: 'sample_block', supportedLanguages: ['arduino'] }],
        programmingLanguages: [{ name: 'arduino', codeGenerator: 'arduino' }]
    };

    it('accepts a valid manifest', () => {
        expect(() => validateExtensionManifest(manifest)).not.toThrow();
    });

    it('rejects malformed manifest shapes', () => {
        expectExtensionError(() => validateExtensionManifest(null), ExtensionErrorCode.EXT_MANIFEST_MISSING_PROPERTY);
        expectExtensionError(() => validateExtensionManifest({ ...manifest, manifestVersion: 2 }), ExtensionErrorCode.EXT_MANIFEST_INVALID_VERSION);
    });

    it('rejects duplicate block and language definitions', () => {
        expect(() =>
            validateExtensionManifest({
                ...manifest,
                blocks: [
                    { type: 'dup', supportedLanguages: ['arduino'] },
                    { type: 'dup', supportedLanguages: ['arduino'] }
                ]
            })
        ).toThrow('Duplicate block type: dup');

        expect(() =>
            validateExtensionManifest({
                ...manifest,
                programmingLanguages: [
                    { name: 'arduino', codeGenerator: 'arduino' },
                    { name: 'arduino', codeGenerator: 'arduino-alt' }
                ]
            })
        ).toThrow('Duplicate programming language: arduino');
    });

    it('rejects unknown languages and missing generator keys', () => {
        expect(() =>
            validateExtensionManifest({
                ...manifest,
                blocks: [{ type: 'sample_block', supportedLanguages: ['python'] }]
            })
        ).toThrow("Unknown language 'python' in block 'sample_block'");

        expect(() => validateGeneratorKey(null, ['sample_block'])).toThrow('Generator does not expose forBlock handlers');
        expect(() => validateGeneratorKey({ forBlock: {} }, ['sample_block'])).toThrow('Missing generator handler for block type: sample_block');
        expect(() => validateGeneratorKey({ forBlock: { sample_block: () => undefined } }, ['sample_block'])).not.toThrow();
    });
});