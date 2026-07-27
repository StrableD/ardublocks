import { loadExtension } from '@src/features/extensions/backend/loader';
import { ExtensionRegistry } from '@src/features/extensions/backend/registry';
import { ExtensionErrorCode } from '@src/features/extensions/errors';
import { invalidExtensionBundlePath, mockEsbuildBuild, validExtensionBundlePath } from '@tests/mocks/features/extensions/loader';
import { resolve } from 'path';
import { CatalogExtension } from '@/features/extensions/manifest';

describe('extension loader', () => {
    const validCatalogExtension = {
        origin: 'builtin' as const,
        rootPath: resolve(__dirname, 'fixtures', 'valid-extension'),
        manifestPath: resolve(__dirname, 'fixtures', 'valid-extension', 'manifest.json'),
        manifest: {
            manifestVersion: 1,
            id: 'ext.valid',
            name: 'Valid Extension',
            version: '1.0.0',
            license: 'MIT',
            entry: 'src/index.ts',
            contributions: {
                blocks: true,
                toolbox: true,
                generators: ['arduino'] as const
            }
        }
    } satisfies CatalogExtension;

    const invalidCatalogExtension = {
        ...validCatalogExtension,
        manifest: {
            ...validCatalogExtension.manifest,
            id: 'ext.invalid'
        }
    } satisfies CatalogExtension;

    beforeEach(() => {
        mockEsbuildBuild.mockReset();
    });

    it('loads valid extensions into the registry', async () => {
        mockEsbuildBuild.mockResolvedValueOnce({
            outputFiles: [{ path: validExtensionBundlePath }]
        });

        const registry = new ExtensionRegistry();

        await expect(loadExtension(registry, validCatalogExtension)).resolves.toBeUndefined();

        expect(mockEsbuildBuild).toHaveBeenCalledWith(
            expect.objectContaining({
                entryPoints: [resolve(validCatalogExtension.rootPath, validCatalogExtension.manifest.entry)]
            })
        );
        expect(registry.hasId(validCatalogExtension.manifest.id)).toBe(true);
        expect(registry.getById(validCatalogExtension.manifest.id)).toMatchObject({
            manifest: validCatalogExtension.manifest,
            activate: expect.any(Function),
            deactivate: expect.any(Function)
        });
    });

    it('throws extension errors for extensions that fail screening', async () => {
        mockEsbuildBuild.mockResolvedValueOnce({
            outputFiles: [{ path: invalidExtensionBundlePath }]
        });

        const registry = new ExtensionRegistry();

        await expect(loadExtension(registry, invalidCatalogExtension)).rejects.toHaveProperty('code', ExtensionErrorCode.EXT_MISSING_PROPERTY);
        expect(registry.hasId(invalidCatalogExtension.manifest.id)).toBe(false);
    });

    it('handles non-extension errors during loading gracefully', async () => {
        mockEsbuildBuild.mockRejectedValueOnce(new Error('esbuild crashed'));

        const registry = new ExtensionRegistry();

        await expect(loadExtension(registry, validCatalogExtension)).resolves.toBeUndefined();
        expect(registry.hasId(validCatalogExtension.manifest.id)).toBe(false);
    });
});
