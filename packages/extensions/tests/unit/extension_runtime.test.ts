import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ExtensionRuntime } from '../../src/frontend/ExtensionRuntime';
import type { CodeGenerator } from '../../src/generators';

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

    beforeEach(() => {
        runtime = new ExtensionRuntime();
        mockGenerator = {
            registerBlockHandlers: vi.fn(),
            clearBlockHandlers: vi.fn(),
            workspaceToCode: vi.fn().mockReturnValue('void setup() {}')
        };
        // Mock client.list
        (runtime as any).client = {
            list: vi.fn().mockResolvedValue(mockExtMeta)
        };
    });

    it('throws errors if methods are called before init()', async () => {
        await expect(runtime.listExtensionMetadata()).rejects.toThrow('ExtensionRuntime not properly initialized yet!');
        expect(() => runtime.getActiveLanguage()).toBe('arduino');
        expect(() => runtime.generateCode({} as any)).toThrow('ExtensionRuntime not properly initialized yet!');
    });

    it('initializes runtime, loads metadata, and supports queries', async () => {
        await runtime.init({
            generators: { arduino: mockGenerator as CodeGenerator } as any,
            services: {
                arduino: {} as any,
                device: {} as any
            }
        });

        const list = await runtime.listExtensionMetadata();
        expect(list).toHaveLength(1);
        expect(list[0].manifest.id).toBe('ext-core');

        const meta = await runtime.getExtensionMetadata('ext-core');
        expect(meta?.manifest.name).toBe('Core Extension');
    });

    it('unloads extension from register', async () => {
        await runtime.init({
            generators: { arduino: mockGenerator as CodeGenerator } as any,
            services: { arduino: {} as any, device: {} as any }
        });

        await runtime.unloadExtension('ext-core');
        const meta = await runtime.getExtensionMetadata('ext-core');
        expect(meta).toBeUndefined();
    });

    it('generates code for active language', async () => {
        await runtime.init({
            generators: { arduino: mockGenerator as CodeGenerator } as any,
            services: { arduino: {} as any, device: {} as any }
        });

        const mockWorkspace = {} as any;
        const code = runtime.generateCode(mockWorkspace);

        expect(code).toBe('void setup() {}');
        expect(mockGenerator.workspaceToCode).toHaveBeenCalledWith(mockWorkspace);
    });

    it('throws error when updating to unsupported language', async () => {
        await runtime.init({
            generators: { arduino: mockGenerator as CodeGenerator } as any,
            services: { arduino: {} as any, device: {} as any }
        });

        await expect(runtime.updateLanguage('python' as any)).rejects.toThrow('Unsupported coding language');
    });
});
