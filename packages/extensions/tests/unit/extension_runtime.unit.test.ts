import type * as Blockly from 'blockly';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as ExtensionService from '../../src/bindings/ardublocks/packages/extensions/backend/extensionservice.js';
import { ExtensionClient } from '../../src/frontend/ExtensionClient';
import type { ExtensionRuntimeOptions } from '../../src/frontend/ExtensionRuntime';
import { ExtensionRuntime } from '../../src/frontend/ExtensionRuntime';
import type { CodeGenerator } from '../../src/generators';
import type { CodingLanguage } from '../../src/manifest';
import type { ExtensionContext } from '../../src/sdk';

vi.mock('../../src/bindings/ardublocks/packages/extensions/backend/extensionservice.js', () => ({
    List: vi.fn().mockResolvedValue([]),
    GetBundle: vi.fn().mockResolvedValue(['', false]),
    Reload: vi.fn().mockResolvedValue(undefined),
    Install: vi.fn().mockResolvedValue(undefined),
    Uninstall: vi.fn().mockResolvedValue(undefined)
}));

describe('ExtensionClient Unit Tests', () => {
    let client: ExtensionClient;

    beforeEach(() => {
        vi.clearAllMocks();
        client = new ExtensionClient();
    });

    it('delegates list, getBundle, reload, install, and uninstall to backend service', async () => {
        await client.list();
        expect(ExtensionService.List).toHaveBeenCalled();

        await client.getBundle('ext-1');
        expect(ExtensionService.GetBundle).toHaveBeenCalledWith('ext-1');

        await client.reload();
        expect(ExtensionService.Reload).toHaveBeenCalled();

        await client.install('/path/to/ext');
        expect(ExtensionService.Install).toHaveBeenCalledWith('/path/to/ext', 'local');

        await client.install('https://github.com/test/repo', 'git');
        expect(ExtensionService.Install).toHaveBeenCalledWith('https://github.com/test/repo', 'git');

        await client.uninstall('ext-1');
        expect(ExtensionService.Uninstall).toHaveBeenCalledWith('ext-1');
    });
});

describe('ExtensionRuntime Unit Tests', () => {
    let runtime: ExtensionRuntime;
    let mockGenerator: Partial<CodeGenerator>;

    const mockExtMeta = [
        {
            origin: 'builtin' as const,
            manifest: {
                id: 'ext-core',
                name: 'Core Extension',
                version: '1.0.0',
                libraries: {
                    arduino: [{ name: 'Wire', version: '1.0.0' }]
                }
            }
        }
    ];

    const getInitOptions = (generator: Partial<CodeGenerator>): ExtensionRuntimeOptions => ({
        generators: {
            arduino: generator as CodeGenerator
        } as unknown as Record<CodingLanguage, CodeGenerator>,
        services: {
            arduino: {} as unknown as ExtensionContext['services']['arduino'],
            device: {} as unknown as ExtensionContext['services']['device']
        }
    });

    beforeEach(() => {
        runtime = new ExtensionRuntime();
        mockGenerator = {
            registerBlockHandlers: vi.fn(),
            clearBlockHandlers: vi.fn(),
            workspaceToCode: vi.fn().mockReturnValue('void setup() {}')
        };
        // Mock client.list
        (runtime as unknown as { client: { list: () => Promise<unknown>; getBundle: (id: string) => Promise<unknown> } }).client = {
            list: vi.fn().mockResolvedValue(mockExtMeta),
            getBundle: vi.fn().mockResolvedValue(['', false])
        };
    });

    it('throws errors if methods are called before init()', async () => {
        await expect(runtime.listExtensionMetadata()).rejects.toThrow('ExtensionRuntime not properly initialized yet!');
        await expect(runtime.loadExtension('ext-core')).rejects.toThrow('ExtensionRuntime not properly initialized yet!');
        await expect(runtime.unloadExtension('ext-core')).rejects.toThrow('ExtensionRuntime not properly initialized yet!');
        await expect(runtime.getExtensionMetadata('ext-core')).rejects.toThrow('ExtensionRuntime not properly initialized yet!');
        expect(() => runtime.hasLibraries('ext-core')).toThrow('ExtensionRuntime not properly initialized yet!');
        expect(() => runtime.getLibraries('ext-core')).toThrow('ExtensionRuntime not properly initialized yet!');
        await expect(runtime.activateExtension('ext-core')).rejects.toThrow('ExtensionRuntime not properly initialized yet!');
        await expect(runtime.deactivateExtension('ext-core')).rejects.toThrow('ExtensionRuntime not properly initialized yet!');
        await expect(runtime.updateLanguage('arduino')).rejects.toThrow('ExtensionRuntime not properly initialized yet!');
        expect(() => runtime.refreshToolbox({} as unknown as Blockly.WorkspaceSvg)).toThrow('ExtensionRuntime not properly initialized yet!');
        expect(() => runtime.setLocale('en')).toThrow('ExtensionRuntime not properly initialized yet!');

        expect(runtime.isExtensionLoaded('ext-core')).toBe(false);
        expect(runtime.isExtensionActive('ext-core')).toBe(false);
        expect(runtime.listActiveExtensions()).toEqual([]);
        expect(runtime.getLocale()).toBe('en');
        expect(runtime.getActiveLanguage()).toBe('arduino');
        expect(() => runtime.generateCode({} as unknown as Blockly.WorkspaceSvg)).toThrow('ExtensionRuntime not properly initialized yet!');
    });

    it('initializes runtime, loads metadata, and supports queries', async () => {
        await runtime.init(getInitOptions(mockGenerator));

        const list = await runtime.listExtensionMetadata();
        expect(list).toHaveLength(1);
        expect(list[0].manifest.id).toBe('ext-core');

        const meta = await runtime.getExtensionMetadata('ext-core');
        expect(meta?.manifest.name).toBe('Core Extension');

        // Load extension to test hasLibraries / getLibraries
        const bundleContent = `
            export default {
                name: 'Core Extension',
                contributes: {
                    blocks: [],
                    generator: { arduino: {} }
                }
            };
        `;
        (runtime as unknown as { client: { getBundle: (id: string) => Promise<unknown> } }).client.getBundle = vi.fn().mockResolvedValue([bundleContent, true]);

        await runtime.loadExtension('ext-core');
        expect(runtime.hasLibraries('ext-core')).toBe(true);
        expect(runtime.getLibraries('ext-core')).toEqual([{ name: 'Wire', version: '1.0.0' }]);
    });

    it('unloads extension from register', async () => {
        await runtime.init(getInitOptions(mockGenerator));

        await runtime.unloadExtension('ext-core');
        const meta = await runtime.getExtensionMetadata('ext-core');
        expect(meta).toBeUndefined();
    });

    it('throws when loading non-existent extension', async () => {
        await runtime.init(getInitOptions(mockGenerator));
        await expect(runtime.loadExtension('unknown-id')).rejects.toThrow("Extension with id 'unknown-id' not found.");
    });

    it('loads extension via bundled code string using dataUri', async () => {
        await runtime.init(getInitOptions(mockGenerator));

        const bundleContent = `
            export default {
                name: 'Core Extension',
                contributes: {
                    blocks: [],
                    generator: {
                        arduino: {
                            dummy_block: () => '// dummy\\n'
                        }
                    }
                }
            };
        `;
        (runtime as unknown as { client: { getBundle: (id: string) => Promise<unknown> } }).client.getBundle = vi.fn().mockResolvedValue([bundleContent, true]);

        await runtime.loadExtension('ext-core');
        expect(runtime.isExtensionLoaded('ext-core')).toBe(true);
    });

    it('activates and deactivates extension', async () => {
        await runtime.init(getInitOptions(mockGenerator));

        const bundleContent = `
            export default {
                name: 'Core Extension',
                contributes: {
                    blocks: [],
                    generator: {
                        arduino: {
                            core_test: () => '// test\\n'
                        }
                    }
                }
            };
        `;
        (runtime as unknown as { client: { getBundle: (id: string) => Promise<unknown> } }).client.getBundle = vi.fn().mockResolvedValue([bundleContent, true]);

        await runtime.loadExtension('ext-core');
        expect(runtime.isExtensionActive('ext-core')).toBe(false);

        const mockWorkspace = {
            updateToolbox: vi.fn()
        } as unknown as Blockly.WorkspaceSvg;

        await runtime.activateExtension('ext-core', mockWorkspace);
        expect(runtime.isExtensionActive('ext-core')).toBe(true);
        expect(runtime.listActiveExtensions()).toContain('ext-core');

        await runtime.deactivateExtension('ext-core', mockWorkspace);
        expect(runtime.isExtensionActive('ext-core')).toBe(false);
    });

    it('wraps errors during activation and deactivation', async () => {
        await runtime.init(getInitOptions(mockGenerator));

        await expect(runtime.activateExtension('non-loaded-ext')).rejects.toThrow('Extension could not be activated');
        await expect(runtime.deactivateExtension('non-loaded-ext')).rejects.toThrow('Extension could not be deactivated');
    });

    it('updates language, generates code, and handles toolbox/locale', async () => {
        const initOpts = getInitOptions(mockGenerator);
        const pythonGen: Partial<CodeGenerator> = {
            registerBlockHandlers: vi.fn(),
            clearBlockHandlers: vi.fn(),
            workspaceToCode: vi.fn().mockReturnValue('# python code')
        };
        initOpts.generators.python = pythonGen as CodeGenerator;

        await runtime.init(initOpts);

        await runtime.updateLanguage('python' as unknown as CodingLanguage);
        expect(runtime.getActiveLanguage()).toBe('python');

        const mockWorkspace = {
            updateToolbox: vi.fn()
        } as unknown as Blockly.WorkspaceSvg;

        const code = runtime.generateCode(mockWorkspace);
        expect(code).toBe('# python code');

        runtime.refreshToolbox(mockWorkspace);
        expect(mockWorkspace.updateToolbox).toHaveBeenCalled();

        runtime.setLocale('de', mockWorkspace);
        expect(runtime.getLocale()).toBe('de');
    });

    it('throws error when updating to unsupported language or register failure', async () => {
        await runtime.init(getInitOptions(mockGenerator));

        await expect(runtime.updateLanguage('ruby' as unknown as CodingLanguage)).rejects.toThrow('Unsupported coding language');
    });
});
