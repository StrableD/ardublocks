import { validateExtensionManifest } from '@src/features/extensions/backend/validation';
import { ExtensionErrorCode } from '@src/features/extensions/errors';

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
        entry: 'index.js',
        contributions: {
            blocks: true,
            toolbox: true,
            generators: ['arduino']
        }
    };

    it('accepts a valid manifest', () => {
        expect(() => validateExtensionManifest(manifest)).not.toThrow();
    });

    it('rejects malformed manifest shapes', () => {
        expectExtensionError(() => validateExtensionManifest(null), ExtensionErrorCode.EXT_MANIFEST_INVALID);
        expectExtensionError(() => validateExtensionManifest({ ...manifest, manifestVersion: 2 }), ExtensionErrorCode.EXT_MANIFEST_INVALID_VERSION);
    });

    it.skip('rejects duplicate block and language definitions', () => {
        //TODO: update test, block and languages are not used anymore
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

    test.todo('rejects unknown languages and missing generator keys');
});
