import { ExtensionRegistry } from "@/core/registry/extensions";
import { BlockRegistry } from "@/core/registry/blocks";
import { GeneratorRegistry } from "@/core/registry/generators";
import { Extension } from "@/core/extensions/types";
import { CodeGenerator } from "blockly";

describe('ExtensionRegistry', () => {
    afterEach(() => {
        ExtensionRegistry.getInstance().clear();
    });
    test('should register and retrieve an extension', () => {
        const registry = ExtensionRegistry.getInstance();
        const mockExtension: Extension = {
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
        const retrieved = registry.get('test-extension');
        expect(retrieved).toBe(mockExtension);
    });

    test('should throw error on duplicate extension id', () => {
        const registry = ExtensionRegistry.getInstance();
        const mockExtension: Extension = {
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
        expect(() => registry.register(mockExtension)).toThrowError();
    });

    test('should clear all extensions', () => {
        const registry = ExtensionRegistry.getInstance();
        const mockExtension: Extension = {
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
        expect(registry.get('test-extension')).toBeUndefined();
    });

    describe('getting behavior', () => {
        beforeEach(() => {
            const registry = ExtensionRegistry.getInstance();
            const mockExtension: Extension = {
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
            const retrieved = registry.get('non-existent-extension');
            expect(retrieved).toBeUndefined();
        });

        test('should return the correct extension for existing id', () => {
            const registry = ExtensionRegistry.getInstance();
            const retrieved = registry.get('test-extension');
            expect(retrieved).toBeDefined();
            expect(retrieved?.manifest.id).toBe('test-extension');
        }

        test('has() should return true for existing extension', () => {
            const registry = ExtensionRegistry.getInstance();
            expect(registry.has('test-extension')).toBe(true);
        });

        test('has() should return false for non-existent extension', () => {
            const registry = ExtensionRegistry.getInstance();
            expect(registry.has('non-existent-extension')).toBe(false);
        });

        test('list() should return all registered extensions', () => {
            const registry = ExtensionRegistry.getInstance();
            const extensions = registry.list();
            expect(extensions.length).toBe(1);
            expect(extensions[0].manifest.id).toBe('test-extension');
        });
    })
});

describe('BlockRegistry', () => {
     afterEach(() => {
        BlockRegistry.getInstance().clear();
    });
    test('should register and retrieve an extension', () => {
        const registry = BlockRegistry.getInstance();
        const mockBlock = {
            type: 'test-block',
            supportedLanguages: []
        };
        registry.register(mockBlock);
        const retrieved = registry.get('test-block');
        expect(retrieved).toBe(mockBlock);
    });

    test('should throw error on duplicate extension id', () => {
        const registry = BlockRegistry.getInstance();
        const mockBlock = {
            type: 'test-block',
            supportedLanguages: []
        };

        registry.register(mockBlock);
        expect(() => registry.register(mockBlock)).toThrowError();
    });

    test('should clear all extensions', () => {
        const registry = BlockRegistry.getInstance();
        const mockBlock = {
            type: 'test-block',
            supportedLanguages: []
        };

        registry.register(mockBlock);
        registry.clear();
        expect(registry.get('test-block')).toBeUndefined();
    });

    describe('getting behavior', () => {
        beforeEach(() => {
            const registry = BlockRegistry.getInstance();
            const mockBlock = {
                type: 'test-block',
                supportedLanguages: []
            };
            registry.register(mockBlock);
        });

        afterEach(() => {
            BlockRegistry.getInstance().clear();
        });

        test('should return undefined for non-existent extension', () => {
            const registry = BlockRegistry.getInstance();
            const retrieved = registry.get('non-existent-block');
            expect(retrieved).toBeUndefined();
        });

        test('should return the correct extension for existing id', () => {
            const registry = BlockRegistry.getInstance();
            const retrieved = registry.get('test-block');
            expect(retrieved).toBeDefined();
            expect(retrieved?.type).toBe('test-block');
        }

        test('has() should return true for existing extension', () => {
            const registry = BlockRegistry.getInstance();
            expect(registry.has('test-block')).toBe(true);
        });

        test('has() should return false for non-existent extension', () => {
            const registry = BlockRegistry.getInstance();
            expect(registry.has('non-existent-block')).toBe(false);
        });

        test('list() should return all registered extensions', () => {
            const registry = BlockRegistry.getInstance();
            const extensions = registry.list();
            expect(extensions.length).toBe(1);
            expect(extensions[0].type).toBe('test-block');
        });
    })
});

describe('GeneratorRegistry', () => {
    beforeAll(() => {
        // Register a block for the generator validation to pass
        const blockRegistry = BlockRegistry.getInstance();
        blockRegistry.register({
            type: 'test-block',
            supportedLanguages: ['test-language']
        });
    });

    afterEach(() => {
        GeneratorRegistry.getInstance().clear();
    });

    test('should register and retrieve a generator', () => {
        const registry = GeneratorRegistry.getInstance();
        const mockGenerator = {
            forBlock: {
                'test-block': jest.fn().mockReturnValue('generated code')
            }
        } as unknown as CodeGenerator;
        registry.register({ language: 'test-language', generator: mockGenerator });
        const retrieved = registry.get('test-language');
        expect(retrieved).toBeDefined();
        expect(retrieved?.generator).toBe(mockGenerator);
    });

    test('should throw error on duplicate generator language', () => {
        const registry = GeneratorRegistry.getInstance();
        const mockGenerator = {
            forBlock: {
                'test-block': jest.fn().mockReturnValue('generated code')
            }
        } as unknown as CodeGenerator;
        registry.register({ language: 'test-language', generator: mockGenerator });
        expect(() => registry.register({ language: 'test-language', generator: mockGenerator })).toThrowError();
    });

    test('should return undefined for non-existent generator', () => {
        const registry = GeneratorRegistry.getInstance();
        const retrieved = registry.get('non-existent-language');
        expect(retrieved).toBeUndefined();
    });

    test('should throw error if generator does not have handler for block type', () => {
        const registry = GeneratorRegistry.getInstance();
        const invalidGenerator = {
            forBlock: {
                // Missing handler for 'test-block'
            }
        } as unknown as CodeGenerator;
        expect(() => registry.register({ language: 'test-language', generator: invalidGenerator })).toThrowError();
    });

    test('should clear all generators', () => {
        const registry = GeneratorRegistry.getInstance();
        const mockGenerator = {
            forBlock: {
                'test-block': jest.fn().mockReturnValue('generated code')
            }
        } as unknown as CodeGenerator;
        registry.register({ language: 'test-language', generator: mockGenerator });
        registry.clear();
        expect(registry.get('test-language')).toBeUndefined();
    });

    describe('getting behavior', () => {
        beforeEach(() => {
            const registry = GeneratorRegistry.getInstance();
            const mockGenerator = {
                forBlock: {
                    'test-block': jest.fn().mockReturnValue('generated code')
                }
            } as unknown as CodeGenerator;
            registry.register({ language: 'test-language', generator: mockGenerator });
        });

        afterEach(() => {
            GeneratorRegistry.getInstance().clear();
        });

        test('getGenerator() should return the generator for existing language', () => {
            const registry = GeneratorRegistry.getInstance();
            const generator = registry.getGenerator('test-language');
            expect(generator).toBeDefined();
        });

        test('getGenerator() should return undefined for non-existent language', () => {
            const registry = GeneratorRegistry.getInstance();
            const generator = registry.getGenerator('non-existent-language');
            expect(generator).toBeUndefined();
        });

        test('has() should return true for existing generator language', () => {
            const registry = GeneratorRegistry.getInstance();
            expect(registry.has('test-language')).toBe(true);
        });

        test('has() should return false for non-existent generator language', () => {
            const registry = GeneratorRegistry.getInstance();
            expect(registry.has('non-existent-language')).toBe(false);
        });

        test('list() should return all registered generators', () => {
            const registry = GeneratorRegistry.getInstance();
            const generators = registry.list();
            expect(generators.length).toBe(1);
            expect(generators[0].language).toBe('test-language');
        });

        test('get() should return the correct generator entry for existing language', () => {
            const registry = GeneratorRegistry.getInstance();
            const entry = registry.get('test-language');
            expect(entry).toBeDefined();
            expect(entry?.language).toBe('test-language');
        });

        test('get() should return undefined for non-existent language', () => {
            const registry = GeneratorRegistry.getInstance();
            const entry = registry.get('non-existent-language');
            expect(entry).toBeUndefined();
        });
    })  
});