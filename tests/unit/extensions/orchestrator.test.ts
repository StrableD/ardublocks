

import '@tests/mocks/features/backendUtilsOs';
import '@tests/mocks/fsPromises';
import { mockDiscoverAll, mockLoadExtension, mockScreenEntry, resetOrchestratorMocks } from '@tests/mocks/features/extensions/orchestrator';

import { join } from 'path';
import { ExtensionBackendOrchestrator } from '@/features/extensions/backend/orchestrator';
import { ExtensionRegistry } from '@/features/extensions/backend/registry';

vi.mock('@/features/extensions/backend/discovery', () => {
    return {
        ExtensionDiscoveryService: vi.fn().mockImplementation(function(this: any) {
            this.discoverAll = mockDiscoverAll;
        })
    };
});

describe('extension orchestrator', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        resetOrchestratorMocks();
    });

    function createOrchestratorWithoutAutoInit(): ExtensionBackendOrchestrator {
        const originalInit = (ExtensionBackendOrchestrator.prototype as any).init;
        // stub init during construction to avoid concurrent calls
        (ExtensionBackendOrchestrator.prototype as any).init = async function () {
            return undefined;
        };
        const inst = new ExtensionBackendOrchestrator();
        // restore original init implementation
        (ExtensionBackendOrchestrator.prototype as any).init = originalInit;
        return inst;
    }

    it('initializes and processes extensions', async () => {
        const discovered = [
            {
                origin: 'builtin',
                rootPath: '/virtual/extensions/ext-1',
                manifestPath: '/virtual/extensions/ext-1/manifest.json'
            }
        ];
        mockDiscoverAll.mockResolvedValue(discovered);
        const { mockReadFile } = await import('@tests/mocks/fsPromises');
        mockReadFile.mockImplementation(async (path: string, _enc?: string) => {
            if (path.endsWith('manifest.json')) {
                return JSON.stringify({ id: 'ext-1', name: 'Ext 1', entry: 'index.ts' });
            }
            return '';
        });

        // loadExtension should register the extension into the provided registry
        mockLoadExtension.mockImplementation(async (registry: any, extension: any) => {
            registry.register({
                ...extension,
                activate: () => undefined,
                deactivate: () => undefined,
                contributes: {}
            });
        });

        const registerSpy = vi.spyOn(ExtensionRegistry.prototype, 'register');
        const orchestrator = createOrchestratorWithoutAutoInit();
        await orchestrator.init();

        expect(registerSpy).toHaveBeenCalledTimes(1);
        const registeredArg = registerSpy.mock.calls[0][0];
        expect(registeredArg.manifest.id).toBe('ext-1');
        expect(mockScreenEntry).toHaveBeenCalled();
        expect(mockLoadExtension).toHaveBeenCalled();
        registerSpy.mockRestore();
    });

    it('initializes only once', async () => {
        // ensure discoverAll resolves quickly
        mockDiscoverAll.mockResolvedValue([]);

        const orchestrator = createOrchestratorWithoutAutoInit();
        const processSpy = vi.spyOn((ExtensionBackendOrchestrator.prototype as any), 'processExtensions').mockImplementation(async () => {
            // noop
        });
        // call init multiple times sequentially
        await orchestrator.init();
        await orchestrator.init();

        expect(processSpy).toHaveBeenCalledTimes(1);
        processSpy.mockRestore();
    });

    it('processes extensions by loading, screening, and registering them', async () => {
        mockDiscoverAll.mockResolvedValue([
            { origin: 'builtin', rootPath: '/a', manifestPath: '/a/manifest.json' }
        ]);
        const { mockReadFile } = await import('@tests/mocks/fsPromises');
        mockReadFile.mockResolvedValue(JSON.stringify({ id: 'ext-2', entry: 'index.ts', name: 'Ext2' }));

        mockLoadExtension.mockImplementation(async (registry: any, extension: any) => {
            registry.register({ ...extension, activate: () => undefined, deactivate: undefined, contributes: {} });
        });

        const registerSpy = vi.spyOn(ExtensionRegistry.prototype, 'register');
        const orchestrator = createOrchestratorWithoutAutoInit();
        await orchestrator.init();

        expect(mockScreenEntry).toHaveBeenCalledWith(expect.objectContaining({ manifest: expect.any(Object) }));
        expect(registerSpy).toHaveBeenCalledTimes(1);
        registerSpy.mockRestore();
    });

    it('handles errors during extension processing gracefully', async () => {
        // discovery returns an entry whose manifest can't be read
        mockDiscoverAll.mockResolvedValue([
            { origin: 'builtin', rootPath: '/bad', manifestPath: '/bad/manifest.json' }
        ]);
        const { mockReadFile } = await import('@tests/mocks/fsPromises');
        mockReadFile.mockRejectedValue(new Error('manifest read error'));

        const registerSpy = vi.spyOn(ExtensionRegistry.prototype, 'register');
        const orchestrator = createOrchestratorWithoutAutoInit();
        await orchestrator.init();

        expect(registerSpy).toHaveBeenCalledTimes(0);
        registerSpy.mockRestore();
    });

    it('lists registered catalog extensions and returns empty list when none are registered', async () => {
        mockDiscoverAll.mockResolvedValue([]);
        const orchestrator = createOrchestratorWithoutAutoInit();
        await orchestrator.init();

        expect(orchestrator.listRegisteredCatalogExtensions()).toEqual([]);
        expect(orchestrator.listLoadedExtensions()).toEqual([]);
    });

    it('lists registered catalog extensions when extensions are registered', async () => {
        mockDiscoverAll.mockResolvedValue([
            { origin: 'builtin', rootPath: '/some-ext', manifestPath: '/some-ext/manifest.json' }
        ]);
        const { mockReadFile } = await import('@tests/mocks/fsPromises');
        mockReadFile.mockResolvedValue(JSON.stringify({ id: 'some-ext', entry: 'index.ts', name: 'Some Ext' }));

        mockLoadExtension.mockImplementation(async (registry: any, extension: any) => {
            registry.register({ ...extension, activate: () => undefined, deactivate: undefined, contributes: {} });
        });

        const orchestrator = createOrchestratorWithoutAutoInit();
        await orchestrator.init();

        const registered = orchestrator.listRegisteredCatalogExtensions();
        expect(registered).toHaveLength(1);
        expect(registered[0].manifest.id).toBe('some-ext');
    });

    it('gets registered and loaded extension by ID and returns undefined for missing', async () => {
        mockDiscoverAll.mockResolvedValue([
            { origin: 'builtin', rootPath: '/ext', manifestPath: '/ext/manifest.json' }
        ]);
        const { mockReadFile } = await import('@tests/mocks/fsPromises');
        mockReadFile.mockResolvedValue(JSON.stringify({ id: 'my-ext', entry: 'index.ts', name: 'My Ext' }));
        mockLoadExtension.mockImplementation(async (registry: any, extension: any) => {
            registry.register({ ...extension, activate: () => 'ok', deactivate: undefined, contributes: {} });
        });

        const orchestrator = createOrchestratorWithoutAutoInit();
        await orchestrator.init();

        const registered = orchestrator.getRegisteredCatalogExtensionById('my-ext');
        expect(registered).toBeDefined();
        expect(orchestrator.getRegisteredCatalogExtensionById('nope')).toBeUndefined();

        const loaded = orchestrator.getLoadedExtensionById('my-ext');
        expect(loaded).toBeDefined();
        expect(typeof loaded?.activate).toBe('function');
        expect(orchestrator.getLoadedExtensionById('nope')).toBeUndefined();
    });

    it('gets loaded extension bundle by ID and returns undefined for missing', async () => {
        mockDiscoverAll.mockResolvedValue([
            { origin: 'builtin', rootPath: '/bundle-ext', manifestPath: '/bundle-ext/manifest.json' }
        ]);
        const { mockReadFile } = await import('@tests/mocks/fsPromises');
        mockReadFile.mockImplementation(async (path: string) => {
            if (path.endsWith('manifest.json')) return JSON.stringify({ id: 'bundle-ext', entry: 'index.ts', name: 'Bundle' });
            if (path.endsWith(join('/bundle-ext', 'dist', 'index.js'))) return 'console.log("bundle")';
            return '';
        });
        mockLoadExtension.mockImplementation(async (registry: any, extension: any) => {
            registry.register({ ...extension, activate: () => undefined, deactivate: undefined, contributes: {} });
        });

        const orchestrator = createOrchestratorWithoutAutoInit();
        await orchestrator.init();

        const bundle = await orchestrator.getLoadedExtensionBundleById('bundle-ext');
        expect(bundle).toContain('console.log("bundle")');

        const missing = await orchestrator.getLoadedExtensionBundleById('nope');
        expect(missing).toBeUndefined();
    });
});