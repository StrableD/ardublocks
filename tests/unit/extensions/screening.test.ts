import { ExtensionScreeningService } from '@/features/extensions/backend/screening';
import type { CatalogExtension } from '@/features/extensions/manifest';

describe('extension screening', () => {
    it('screens valid extensions successfully', () => {
        const screening = new ExtensionScreeningService();
        const validExtension = {
            origin: 'builtin',
            rootPath: '/path/to/extension',
            manifestPath: '/path/to/extension/manifest.json',
            manifest: {
                manifestVersion: 1,
                id: 'com.example.extension',
                version: '1.0.0',
                name: 'Example Extension',
                description: 'An example extension for testing.',
                license: 'MIT',
                entry: 'index.js',
                contributions: {
                    blocks: true,
                    toolbox: true,
                    generators: ['arduino']
                }
            }
        } as CatalogExtension;
        expect(() => screening.screenEntry(validExtension)).not.toThrow();
    });
    it('throws extension errors for invalid extensions', () => {
        const screening = new ExtensionScreeningService();
        const invalidExtension = {
            origin: 'builtin',
            rootPath: '/path/to/extension',
            manifestPath: '/path/to/extension/manifest.json',
            manifest: {
                manifestVersion: 1, // Unsupported manifest version
                id: 'com.example.invalid-extension',
                name: 'Invalid Extension',
                description: 'An invalid extension for testing.',
                license: 'MIT',
                entry: 'index.js',
                contributions: {
                    blocks: true,
                    toolbox: true,
                    generators: ['unsupported-language' as unknown]
                }
            }
        } as unknown as CatalogExtension;
        expect(() => screening.screenEntry(invalidExtension)).toThrow();
    });
});
