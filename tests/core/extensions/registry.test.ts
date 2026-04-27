import {
    BlockRegistry,
    ExtensionRegistry,
    type RegisteredExtension
} from '@/features/extensions';
import { GeneratorRegistry, type BlockGeneratorHandler } from '@/features/generators';

describe('ExtensionRegistry', () => {
    afterEach(() => {
        ExtensionRegistry.getInstance().clear();
    });
    test('should register and retrieve an extension', () => {
        const registry = ExtensionRegistry.getInstance();
        const mockExtension: RegisteredExtension = {
            manifest: {
                manifestVersion: 1,
                id: 'test-extension',
                name: 'Test Extension',
                version: '1.0.0',
                license: 'MIT',
                blocks: [],
                programmingLanguages: []
            },
            activate: jest.fn().mockResolvedValue(undefined),
            deactivate: jest.fn().mockResolvedValue(undefined)
        };
        registry.register(mockExtension);
        const retrieved = registry.getById('test-extension');
        expect(retrieved).toBe(mockExtension);
    });

    test('should throw error on duplicate extension id', () => {
        const registry = ExtensionRegistry.getInstance();
        const mockExtension: RegisteredExtension = {
            manifest: {
                manifestVersion: 1,
                id: 'duplicate-extension',
                name: 'Duplicate Extension',
                version: '1.0.0',
                license: 'MIT',
                blocks: [],
                programmingLanguages: []
            },
            activate: jest.fn().mockResolvedValue(undefined),
            deactivate: jest.fn().mockResolvedValue(undefined)
        };
        registry.register(mockExtension);
        expect(() => registry.register(mockExtension)).toThrow();
    });

    test('should clear all extensions', () => {
        const registry = ExtensionRegistry.getInstance();
        const mockExtension: RegisteredExtension = {
            manifest: {
                manifestVersion: 1,
                id: 'test-extension',
                name: 'Test Extension',
                version: '1.0.0',
                license: 'MIT',
                blocks: [],
                programmingLanguages: []
            },
            activate: jest.fn().mockResolvedValue(undefined),
            deactivate: jest.fn().mockResolvedValue(undefined)
        };
        registry.register(mockExtension);
        registry.clear();
        expect(registry.getById('test-extension')).toBeUndefined();
    });

    describe('getting behavior', () => {
        beforeEach(() => {
            const registry = ExtensionRegistry.getInstance();
            const mockExtension: RegisteredExtension = {
                manifest: {
                    manifestVersion: 1,
                    id: 'test-extension',
                    name: 'Test Extension',
                    version: '1.0.0',
                    license: 'MIT',
                    blocks: [],
                    programmingLanguages: []
                },
                activate: jest.fn().mockResolvedValue(undefined),
                deactivate: jest.fn().mockResolvedValue(undefined)
            };
            registry.register(mockExtension);
        });

        afterEach(() => {
            ExtensionRegistry.getInstance().clear();
        });

        test('should return undefined for non-existent extension', () => {
            const registry = ExtensionRegistry.getInstance();
            const retrieved = registry.getById('non-existent-extension');
            expect(retrieved).toBeUndefined();
        });

        test('should return the correct extension for existing id', () => {
            const registry = ExtensionRegistry.getInstance();
            const retrieved = registry.getById('test-extension');
            expect(retrieved).toBeDefined();
            expect(retrieved?.manifest.id).toBe('test-extension');
        });

        test('has() should return true for existing extension', () => {
            const registry = ExtensionRegistry.getInstance();
            expect(registry.hasId('test-extension')).toBe(true);
        });

        test('has() should return false for non-existent extension', () => {
            const registry = ExtensionRegistry.getInstance();
            expect(registry.hasId('non-existent-extension')).toBe(false);
        });

        test('list() should return all registered extensions', () => {
            const registry = ExtensionRegistry.getInstance();
            const extensions = registry.list();
            expect(extensions.length).toBe(1);
            expect(extensions[0].manifest.id).toBe('test-extension');
        });
    });
});

describe('BlockRegistry', () => {
    const mockBlock = {
        type: 'test-block',
        supportedLanguages: ['arduino']
    };
    afterEach(() => {
        BlockRegistry.getInstance().clear();
    });
    test('should register and retrieve an extension', () => {
        const registry = BlockRegistry.getInstance();
        registry.register(mockBlock);
        const retrieved = registry.getById('test-block');
        expect(retrieved).toBe(mockBlock);
    });

    test('should throw error on duplicate extension id', () => {
        const registry = BlockRegistry.getInstance();
        registry.register(mockBlock);
        expect(() => registry.register(mockBlock)).toThrow();
    });

    test('should clear all extensions', () => {
        const registry = BlockRegistry.getInstance();
        registry.register(mockBlock);
        registry.clear();
        expect(registry.getById('test-block')).toBeUndefined();
    });

    describe('getting behavior', () => {
        beforeEach(() => {
            const registry = BlockRegistry.getInstance();
            registry.register(mockBlock);
        });

        afterEach(() => {
            BlockRegistry.getInstance().clear();
        });

        test('should return undefined for non-existent extension', () => {
            const registry = BlockRegistry.getInstance();
            const retrieved = registry.getById('non-existent-block');
            expect(retrieved).toBeUndefined();
        });

        test('should return the correct extension for existing id', () => {
            const registry = BlockRegistry.getInstance();
            const retrieved = registry.getById('test-block');
            expect(retrieved).toBeDefined();
            expect(retrieved?.type).toBe('test-block');
        });

        test('has() should return true for existing extension', () => {
            const registry = BlockRegistry.getInstance();
            expect(registry.hasId('test-block')).toBe(true);
        });

        test('has() should return false for non-existent extension', () => {
            const registry = BlockRegistry.getInstance();
            expect(registry.hasId('non-existent-block')).toBe(false);
        });

        test('list() should return all registered extensions', () => {
            const registry = BlockRegistry.getInstance();
            const extensions = registry.list();
            expect(extensions.length).toBe(1);
            expect(extensions[0].type).toBe('test-block');
        });
    });
});

describe('GeneratorRegistry', () => {
    const registered: Record<string, BlockGeneratorHandler> = {};
    const mockAdapter = {
        clearBlockHandlers: () => {
            Object.keys(registered).forEach(key => delete registered[key]);
        },
        registerBlockHandlers: (handlers: Record<string, BlockGeneratorHandler>) => {
            Object.assign(registered, handlers);
        }
    };

    afterEach(() => {
        GeneratorRegistry.getInstance().clear();
    });

    test('should register language adapter', () => {
        const registry = GeneratorRegistry.getInstance();
        registry.registerLanguage('test-language', mockAdapter);
        expect(registry.hasLanguage('test-language')).toBe(true);
    });

    test('should replace handlers for language', () => {
        const registry = GeneratorRegistry.getInstance();
        registry.registerLanguage('test-language', mockAdapter);

        registry.replaceHandlers('test-language', {
            'test-block': () => 'generated code'
        });

        expect(typeof registered['test-block']).toBe('function');
    });

    test('should throw for unknown language', () => {
        const registry = GeneratorRegistry.getInstance();
        expect(() => registry.replaceHandlers('unknown-language', {})).toThrow();
    });
});
