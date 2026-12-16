import type { ArduinoRuntime } from '@ardublocks/arduino-cli/frontend';
import type { ExtensionRuntime } from '@ardublocks/extensions/frontend';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EventBus } from './EventBus';
import { ExtensionController } from './ExtensionController';
import type { WorkspaceController } from './WorkspaceController';

describe('ExtensionController Unit Tests', () => {
    let mockRuntime: {
        loadExtension: ReturnType<typeof vi.fn>;
        unloadExtension: ReturnType<typeof vi.fn>;
        activateExtension: ReturnType<typeof vi.fn>;
        deactivateExtension: ReturnType<typeof vi.fn>;
        isExtensionLoaded: ReturnType<typeof vi.fn>;
        isExtensionActive: ReturnType<typeof vi.fn>;
        listExtensionMetadata: ReturnType<typeof vi.fn>;
        getExtensionMetadata: ReturnType<typeof vi.fn>;
        getLibraries: ReturnType<typeof vi.fn>;
        refreshToolbox: ReturnType<typeof vi.fn>;
    };
    let mockArduinoRuntime: {
        installLibrary: ReturnType<typeof vi.fn>;
    };
    let mockWorkspace: {
        current?: unknown;
    };
    let eventBus: EventBus;
    let controller: ExtensionController;

    const builtinExt = {
        origin: 'builtin' as const,
        manifest: {
            id: 'ext-builtin-math',
            name: 'Builtin Math',
            version: '1.0.0',
            description: 'Math blocks',
            authors: ['Ardublocks']
        }
    };

    const firstPartyExt = {
        origin: 'first-party' as const,
        manifest: {
            id: 'ext-servo',
            name: 'Servo Control',
            version: '1.2.0',
            description: 'Servo blocks',
            authors: ['Ardublocks']
        }
    };

    const thirdPartyExt = {
        origin: 'third-party' as const,
        manifest: {
            id: 'ext-custom-sensor',
            name: 'Custom Sensor',
            version: '0.1.0',
            description: 'Custom sensor',
            authors: ['Community']
        }
    };

    beforeEach(() => {
        eventBus = new EventBus();
        mockWorkspace = {
            current: {}
        };
        mockArduinoRuntime = {
            installLibrary: vi.fn().mockResolvedValue(undefined)
        };
        mockRuntime = {
            loadExtension: vi.fn().mockResolvedValue(undefined),
            unloadExtension: vi.fn().mockResolvedValue(undefined),
            activateExtension: vi.fn().mockResolvedValue(undefined),
            deactivateExtension: vi.fn().mockResolvedValue(undefined),
            isExtensionLoaded: vi.fn().mockReturnValue(false),
            isExtensionActive: vi.fn().mockReturnValue(false),
            listExtensionMetadata: vi.fn().mockResolvedValue([builtinExt, firstPartyExt, thirdPartyExt]),
            getExtensionMetadata: vi.fn().mockImplementation((id: string) => {
                const list = [builtinExt, firstPartyExt, thirdPartyExt];
                return Promise.resolve(list.find(e => e.manifest.id === id));
            }),
            getLibraries: vi.fn().mockImplementation((id: string) => {
                if (id === 'ext-servo') {
                    return [{ name: 'Servo', version: '1.2.0' }];
                }
                return [];
            }),
            refreshToolbox: vi.fn()
        };

        controller = new ExtensionController(
            mockRuntime as unknown as ExtensionRuntime,
            mockArduinoRuntime as unknown as ArduinoRuntime,
            mockWorkspace as unknown as WorkspaceController,
            eventBus
        );
    });

    describe('Lifecycle: Load, Activate, Deactivate, Unload', () => {
        it('loads extension and emits extensionLoaded', async () => {
            const spy = vi.fn();
            eventBus.on('extensionLoaded', spy);

            await controller.load('ext-servo');

            expect(mockRuntime.loadExtension).toHaveBeenCalledWith('ext-servo');
            expect(spy).toHaveBeenCalledWith('ext-servo');
        });

        it('activates extension after installing required libraries', async () => {
            const spy = vi.fn();
            eventBus.on('extensionActivated', spy);

            await controller.activate('ext-servo');

            expect(mockArduinoRuntime.installLibrary).toHaveBeenCalledWith('Servo', '1.2.0');
            expect(mockRuntime.activateExtension).toHaveBeenCalledWith('ext-servo', mockWorkspace.current);
            expect(spy).toHaveBeenCalledWith('ext-servo');
        });

        it('deactivates extension and emits extensionDeactivated', async () => {
            const spy = vi.fn();
            eventBus.on('extensionDeactivated', spy);

            await controller.deactivate('ext-servo');

            expect(mockRuntime.deactivateExtension).toHaveBeenCalledWith('ext-servo', mockWorkspace.current);
            expect(spy).toHaveBeenCalledWith('ext-servo');
        });

        it('unloads extension after deactivating it and emits extensionUnloaded', async () => {
            const spy = vi.fn();
            eventBus.on('extensionUnloaded', spy);

            await controller.unload('ext-servo');

            expect(mockRuntime.deactivateExtension).toHaveBeenCalledWith('ext-servo', mockWorkspace.current);
            expect(mockRuntime.unloadExtension).toHaveBeenCalledWith('ext-servo');
            expect(spy).toHaveBeenCalledWith('ext-servo');
        });
    });

    describe('Queries & Checks', () => {
        it('checks if extension is active', () => {
            mockRuntime.isExtensionActive.mockReturnValueOnce(true);
            expect(controller.isActive('ext-servo')).toBe(true);
        });

        it('lists all extension metadata', async () => {
            const list = await controller.list();
            expect(list).toHaveLength(3);
            expect(list[0].manifest.id).toBe('ext-builtin-math');
        });

        it('throws error when getting libraries for non-existent extension', async () => {
            await expect(controller.getLibraries('non-existent-id')).rejects.toThrow('Extension with id non-existent-id not found');
        });
    });

    describe('Workspace Opened Hook & Auto-Setup', () => {
        it('auto-loads non-third-party extensions and activates builtin extensions on workspaceOpened', async () => {
            eventBus.emit('workspaceOpened', undefined);

            await vi.waitFor(() => {
                expect(mockRuntime.loadExtension).toHaveBeenCalledWith('ext-builtin-math');
                expect(mockRuntime.loadExtension).toHaveBeenCalledWith('ext-servo');
                expect(mockRuntime.loadExtension).not.toHaveBeenCalledWith('ext-custom-sensor');
                expect(mockRuntime.activateExtension).toHaveBeenCalledWith('ext-builtin-math', mockWorkspace.current);
            });
        });
    });
});
