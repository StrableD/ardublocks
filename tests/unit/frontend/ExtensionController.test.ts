import { ExtensionController } from '@/platform/frontend/gui/src/lib/controller/ExtensionController';

describe('ExtensionController', () => {
    let controller: any;
    let mockRuntime: any;
    let mockArduinoRuntime: any;
    let mockWorkspace: any;
    let mockEventBus: any;
    let mockClient: any;
    let eventHandlers: { [key: string]: Function };

    beforeEach(() => {
        eventHandlers = {};
        
        mockRuntime = {
            listExtensionMetadata: vi.fn(),
            refreshToolbox: vi.fn(),
            loadExtension: vi.fn(),
            unloadExtension: vi.fn(),
            activateExtension: vi.fn(),
            deactivateExtension: vi.fn(),
            isExtensionActive: vi.fn(),
            isExtensionLoaded: vi.fn(),
            getExtensionMetadata: vi.fn(),
            getLibraries: vi.fn().mockResolvedValue([])
        };

        mockArduinoRuntime = {
            installLibrary: vi.fn()
        };

        mockWorkspace = {
            current: { id: 'workspace-1' }
        };

        mockEventBus = {
            on: vi.fn((event, handler) => {
                eventHandlers[event] = handler;
            }),
            emit: vi.fn()
        };

        mockClient = {
            install: vi.fn(),
            uninstall: vi.fn(),
            list: vi.fn(),
            reload: vi.fn(),
            bundle: vi.fn()
        };

        // We use 'any' to bypass TS errors since we are in TDD and the real class isn't updated yet.
        const Controller = ExtensionController as any;
        controller = new Controller(mockRuntime, mockArduinoRuntime, mockWorkspace, mockEventBus, mockClient);
    });

    describe('setup() via workspaceOpened', () => {
        it('loads third-party extensions', async () => {
            const metadataList = [
                { origin: 'builtin', manifest: { id: 'ext-builtin' } },
                { origin: 'third-party', manifest: { id: 'ext-third-party' } },
                { origin: 'user', manifest: { id: 'ext-user' } }
            ];
            mockRuntime.listExtensionMetadata.mockResolvedValue(metadataList);
            mockRuntime.getExtensionMetadata.mockImplementation(async (id: string) => 
                metadataList.find(m => m.manifest.id === id)
            );

            // Setup is triggered by workspaceOpened
            const setupPromise = eventHandlers['workspaceOpened']();
            await setupPromise;

            // wait for async foreach logic inside setup if necessary
            await new Promise(process.nextTick);

            expect(mockRuntime.listExtensionMetadata).toHaveBeenCalled();
            expect(mockRuntime.loadExtension).toHaveBeenCalledWith('ext-builtin');
            expect(mockRuntime.loadExtension).toHaveBeenCalledWith('ext-third-party');
            expect(mockRuntime.loadExtension).toHaveBeenCalledWith('ext-user');
        });
    });

    describe('install()', () => {
        it('calls client.install and reloads toolboxes on success', async () => {
            mockClient.install.mockResolvedValue({ success: true });

            await controller.install('github:some/repo');

            expect(mockClient.install).toHaveBeenCalledWith('github:some/repo');
            expect(mockRuntime.refreshToolbox).toHaveBeenCalledWith(mockWorkspace.current);
        });

        it('handles API failures correctly', async () => {
            const error = new Error('Network error');
            mockClient.install.mockRejectedValue(error);

            await expect(controller.install('github:some/repo')).rejects.toThrow('Network error');

            expect(mockClient.install).toHaveBeenCalledWith('github:some/repo');
            expect(mockRuntime.refreshToolbox).not.toHaveBeenCalled();
        });
    });

    describe('uninstall()', () => {
        it('calls client.uninstall and reloads toolboxes on success', async () => {
            mockClient.uninstall.mockResolvedValue({ success: true });

            await controller.uninstall('ext-id-123');

            expect(mockClient.uninstall).toHaveBeenCalledWith('ext-id-123');
            expect(mockRuntime.refreshToolbox).toHaveBeenCalledWith(mockWorkspace.current);
        });

        it('handles API failures correctly', async () => {
            const error = new Error('Not found');
            mockClient.uninstall.mockRejectedValue(error);

            await expect(controller.uninstall('ext-id-123')).rejects.toThrow('Not found');

            expect(mockClient.uninstall).toHaveBeenCalledWith('ext-id-123');
            expect(mockRuntime.refreshToolbox).not.toHaveBeenCalled();
        });
    });
});
