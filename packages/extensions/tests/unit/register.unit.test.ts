import * as Blockly from 'blockly/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExtensionError } from '../../src/errors';
import { ExtensionRegister } from '../../src/frontend/register';
import type { FrontendExtension, FrontendExtensionMetadata } from '../../src/frontend/types';
import type { CodeGenerator } from '../../src/generators';
import type { ExtensionManifest } from '../../src/manifest';
import type { ExtensionContext } from '../../src/sdk';

describe('ExtensionRegister Unit Tests', () => {
    let mockGenerator: Partial<CodeGenerator>;
    let register: ExtensionRegister;
    let mockWorkspace: Blockly.WorkspaceSvg;

    const baseManifest: ExtensionManifest = {
        manifestVersion: 1,
        id: 'test-ext',
        name: 'Test Extension',
        version: '1.0.0',
        entry: './',
        description: 'Test Description',
        contributions: {
            blocks: false,
            toolbox: false,
            generators: ['arduino']
        },
        libraries: {
            arduino: [{ name: 'Servo', version: '1.0.0' }]
        }
    };

    const emptyToolbox = { kind: 'category', name: 'Servo', contents: [] } as unknown as Blockly.utils.toolbox.ToolboxItemInfo;

    const defaultServices: ExtensionContext['services'] = {
        logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }
    };

    const createCtx = (blocklyInstance: typeof Blockly = Blockly as unknown as typeof Blockly): ExtensionContext => ({
        workspace: mockWorkspace,
        Blockly: blocklyInstance,
        services: defaultServices
    });

    beforeEach(() => {
        mockGenerator = {
            registerBlockHandlers: vi.fn(),
            clearBlockHandlers: vi.fn(),
            workspaceToCode: vi.fn().mockReturnValue('// generated code\n')
        };
        register = new ExtensionRegister({
            arduino: mockGenerator as CodeGenerator
        });
        mockWorkspace = {
            updateToolbox: vi.fn()
        } as unknown as Blockly.WorkspaceSvg;
    });

    describe('Metadata & Extension Registration', () => {
        it('registers extension metadata and avoids duplicates', () => {
            const meta: FrontendExtensionMetadata = {
                origin: 'builtin',
                manifest: baseManifest
            };

            register.registerExtensionMetadata(meta);
            expect(register.listExtensionMetadata()).toHaveLength(1);
            expect(register.getExtensionMetadata('test-ext')).toEqual(meta);

            // Duplicate registration
            register.registerExtensionMetadata(meta);
            expect(register.listExtensionMetadata()).toHaveLength(1);
        });

        it('registers full extension and retrieves combined extension object', () => {
            const ext: FrontendExtension = {
                origin: 'first-party',
                manifest: baseManifest,
                contributes: {
                    blocks: [],
                    toolbox: { kind: 'category', name: 'Servo', contents: [] },
                    generator: {
                        arduino: {
                            servo_write: () => '// servo write\n'
                        }
                    }
                }
            };

            register.registerExtension(ext);
            const retrieved = register.getExtension('test-ext');

            expect(retrieved).toBeDefined();
            expect(retrieved?.origin).toBe('first-party');
            expect(retrieved?.contributes.toolbox.name).toBe('Servo');
        });

        it('unregisters extension and cleans up stored metadata and contributions', () => {
            const ext: FrontendExtension = {
                origin: 'first-party',
                manifest: baseManifest,
                contributes: {
                    blocks: [],
                    toolbox: { kind: 'category', name: 'Servo', contents: [] },
                    generator: {}
                }
            };

            register.registerExtension(ext);
            expect(register.getExtension('test-ext')).toBeDefined();

            register.unregisterExtension('test-ext');
            expect(register.getExtension('test-ext')).toBeUndefined();
            expect(register.getExtensionMetadata('test-ext')).toBeUndefined();
        });
    });

    describe('Activation & Deactivation Lifecycle', () => {
        it('activates and deactivates extensions properly tracking active state', async () => {
            const activateFn = vi.fn();
            const deactivateFn = vi.fn();

            const ext: FrontendExtension = {
                origin: 'builtin',
                manifest: baseManifest,
                activate: activateFn,
                deactivate: deactivateFn,
                contributes: {
                    blocks: [],
                    toolbox: { kind: 'category', name: 'Servo', contents: [] },
                    generator: {}
                }
            };

            register.registerExtension(ext);
            expect(register.isExtensionActive('test-ext')).toBe(false);

            const ctx = createCtx();

            // Activate
            await register.activateExtension('test-ext', ctx);
            expect(register.isExtensionActive('test-ext')).toBe(true);
            expect(activateFn).toHaveBeenCalledWith(ctx);
            expect(mockWorkspace.updateToolbox).toHaveBeenCalled();

            // Deactivate
            await register.deactivateExtension('test-ext', ctx);
            expect(register.isExtensionActive('test-ext')).toBe(false);
            expect(deactivateFn).toHaveBeenCalledWith(ctx);
        });

        it('throws error when activating non-existent extension', async () => {
            const ctx = createCtx();
            await expect(register.activateExtension('unknown', ctx)).rejects.toThrow("Extension with id 'unknown' not found.");
        });

        it('is idempotent when activating already active extension or deactivating inactive extension', async () => {
            const ext: FrontendExtension = {
                origin: 'builtin',
                manifest: baseManifest,
                contributes: {
                    blocks: [],
                    toolbox: { kind: 'category', name: 'Servo', contents: [] },
                    generator: {}
                }
            };

            register.registerExtension(ext);
            const ctx = createCtx();

            await register.activateExtension('test-ext', ctx);
            // Second activation is a no-op returning true
            const res = await register.activateExtension('test-ext', ctx);
            expect(res).toBe(true);

            await register.deactivateExtension('test-ext', ctx);
            // Second deactivation is a no-op returning true
            const res2 = await register.deactivateExtension('test-ext', ctx);
            expect(res2).toBe(true);
        });
    });

    describe('Library Queries', () => {
        it('checks and gets library dependencies for language', () => {
            const ext: FrontendExtension = {
                origin: 'builtin',
                manifest: baseManifest,
                contributes: { blocks: [], toolbox: emptyToolbox, generator: {} }
            };

            register.registerExtension(ext);

            expect(register.hasLibraries('test-ext', 'arduino')).toBe(true);
            expect(register.hasLibraries('test-ext', 'python')).toBe(false);
            expect(register.getLibraries('test-ext', 'arduino')).toEqual([{ name: 'Servo', version: '1.0.0' }]);
        });
    });

    describe('Language Updates & Duplicate Generator Key Validation', () => {
        it('registers block handlers into generator when updateLanguage is called', async () => {
            const ext: FrontendExtension = {
                origin: 'builtin',
                manifest: baseManifest,
                contributes: {
                    blocks: [],
                    toolbox: emptyToolbox,
                    generator: {
                        arduino: {
                            servo_move: () => '// move\n'
                        }
                    }
                }
            };

            register.registerExtension(ext);
            const ctx = createCtx();
            await register.activateExtension('test-ext', ctx);

            register.updateLanguage('arduino');
            expect(mockGenerator.registerBlockHandlers).toHaveBeenCalledWith(
                expect.objectContaining({
                    servo_move: expect.any(Function)
                })
            );
        });

        it('throws ExtensionError on duplicate generator keys across active extensions', async () => {
            const ext1: FrontendExtension = {
                origin: 'first-party',
                manifest: { ...baseManifest, id: 'ext-1', name: 'Ext 1' },
                contributes: {
                    blocks: [],
                    toolbox: emptyToolbox,
                    generator: {
                        arduino: {
                            duplicate_key: () => '// key 1\n'
                        }
                    }
                }
            };

            const ext2: FrontendExtension = {
                origin: 'first-party',
                manifest: { ...baseManifest, id: 'ext-2', name: 'Ext 2' },
                contributes: {
                    blocks: [],
                    toolbox: emptyToolbox,
                    generator: {
                        arduino: {
                            duplicate_key: () => '// key 2\n'
                        }
                    }
                }
            };

            register.registerExtension(ext1);
            register.registerExtension(ext2);

            const ctx = createCtx();
            await register.activateExtension('ext-1', ctx);
            await register.activateExtension('ext-2', ctx);

            expect(() => register.updateLanguage('arduino')).toThrowError(ExtensionError);
        });

        it('throws error when updating language with missing generator', () => {
            expect(() => register.updateLanguage('unsupported_lang')).toThrow('No generator found for language unsupported_lang');
        });
    });

    describe('Code Generation', () => {
        it('delegates code generation to language generator', () => {
            const code = register.generateCode('arduino', mockWorkspace);
            expect(code).toBe('// generated code\n');
            expect(mockGenerator.workspaceToCode).toHaveBeenCalledWith(mockWorkspace);
        });

        it('throws error when generating code for unsupported language', () => {
            expect(() => register.generateCode('ruby', mockWorkspace)).toThrow('No generator found for language ruby');
        });
    });

    describe('Localization & Messages', () => {
        it('applies layered fallback with English as baseline for partial translations', async () => {
            const ext: FrontendExtension = {
                origin: 'first-party',
                manifest: { ...baseManifest, id: 'ext-partial-i18n', name: 'Partial i18n' },
                contributes: {
                    blocks: [],
                    toolbox: emptyToolbox,
                    generator: {},
                    messages: {
                        en: {
                            KEY_ONE: 'One (EN)',
                            KEY_TWO: 'Two (EN)'
                        },
                        de: {
                            KEY_ONE: 'Eins (DE)'
                        }
                    }
                }
            };

            register.registerExtension(ext);
            const dummyBlockly = { Msg: {} as Record<string, string> } as unknown as typeof Blockly;
            const ctx = createCtx(dummyBlockly);
            await register.activateExtension('ext-partial-i18n', ctx);

            register.setLocale('de', dummyBlockly);
            expect(dummyBlockly.Msg.KEY_ONE).toBe('Eins (DE)');
            expect(dummyBlockly.Msg.KEY_TWO).toBe('Two (EN)');
        });

        it('applies layered fallback with English as baseline when activated directly in non-English locale with partial translations', async () => {
            const deRegister = new ExtensionRegister({
                arduino: mockGenerator as CodeGenerator
            });
            deRegister.setLocale('de');

            const ext: FrontendExtension = {
                origin: 'first-party',
                manifest: { ...baseManifest, id: 'ext-partial-i18n-2', name: 'Partial i18n 2' },
                contributes: {
                    blocks: [],
                    toolbox: emptyToolbox,
                    generator: {},
                    messages: {
                        en: {
                            KEY_ONE: 'One (EN)',
                            KEY_TWO: 'Two (EN)'
                        },
                        de: {
                            KEY_ONE: 'Eins (DE)'
                        }
                    }
                }
            };

            deRegister.registerExtension(ext);
            const dummyBlockly = { Msg: {} as Record<string, string> } as unknown as typeof Blockly;
            const ctx = createCtx(dummyBlockly);
            await deRegister.activateExtension('ext-partial-i18n-2', ctx);

            expect(dummyBlockly.Msg.KEY_ONE).toBe('Eins (DE)');
            expect(dummyBlockly.Msg.KEY_TWO).toBe('Two (EN)');
        });

        it('protects against prototype pollution keys in contributes.messages', async () => {
            const ext: FrontendExtension = {
                origin: 'first-party',
                manifest: { ...baseManifest, id: 'ext-malicious', name: 'Malicious' },
                contributes: {
                    blocks: [],
                    toolbox: emptyToolbox,
                    generator: {},
                    messages: {
                        en: JSON.parse('{"__proto__": {"polluted": true}, "SAFE_KEY": "Safe"}')
                    }
                }
            };

            register.registerExtension(ext);
            const dummyBlockly = { Msg: {} as Record<string, string> } as unknown as typeof Blockly;
            const ctx = createCtx(dummyBlockly);
            await register.activateExtension('ext-malicious', ctx);

            register.setLocale('en', dummyBlockly);
            expect((Object.prototype as { polluted?: boolean }).polluted).toBeUndefined();
            expect(dummyBlockly.Msg.SAFE_KEY).toBe('Safe');
        });
    });
});
