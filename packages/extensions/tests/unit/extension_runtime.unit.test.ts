import type * as Blockly from 'blockly';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ExtensionRuntimeOptions } from '../../src/frontend/ExtensionRuntime';
import { ExtensionRuntime } from '../../src/frontend/ExtensionRuntime';
import type { CodeGenerator } from '../../src/generators';
import type { CodingLanguage } from '../../src/manifest';
import type { ExtensionContext } from '../../src/sdk';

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
        (runtime as unknown as { client: { list: () => Promise<unknown> } }).client = {
            list: vi.fn().mockResolvedValue(mockExtMeta)
        };
    });

    it('throws errors if methods are called before init()', async () => {
        await expect(runtime.listExtensionMetadata()).rejects.toThrow('ExtensionRuntime not properly initialized yet!');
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
    });

    it('unloads extension from register', async () => {
        await runtime.init(getInitOptions(mockGenerator));

        await runtime.unloadExtension('ext-core');
        const meta = await runtime.getExtensionMetadata('ext-core');
        expect(meta).toBeUndefined();
    });

    it('generates code for active language', async () => {
        await runtime.init(getInitOptions(mockGenerator));

        const mockWorkspace = {} as unknown as Blockly.WorkspaceSvg;
        const code = runtime.generateCode(mockWorkspace);

        expect(code).toBe('void setup() {}');
        expect(mockGenerator.workspaceToCode).toHaveBeenCalledWith(mockWorkspace);
    });

    it('throws error when updating to unsupported language', async () => {
        await runtime.init(getInitOptions(mockGenerator));

        await expect(runtime.updateLanguage('python' as unknown as CodingLanguage)).rejects.toThrow('Unsupported coding language');
    });
});
