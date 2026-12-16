import type { FrontendExtension } from '@ardublocks/extensions/frontend';
import { defineBlocks, defineExtension } from '@ardublocks/extensions/sdk';
import type * as Blockly from 'blockly';
import { beforeEach, describe, expect, it } from 'vitest';
import { createTestEnvironment, type TestEnvironment } from '../../../harness';

describe('Tier 2: Extension Boundary & Corner Cases E2E', () => {
    let env: TestEnvironment;

    beforeEach(() => {
        env = createTestEnvironment();
    });

    it('TC2.1: should reject loading non-existent extension ID with descriptive error', async () => {
        const extRuntime = await env.createExtensionRuntime();

        await expect(extRuntime.loadExtension('non_existent_extension_id')).rejects.toThrow("Extension with id 'non_existent_extension_id' not found.");
    });

    it('TC2.2: should throw EXT_DUPLICATE_GENERATOR_KEY when two active extensions define identical block generator keys', async () => {
        const extRuntime = await env.createExtensionRuntime();
        const workspace = env.workspace.getWorkspace() as unknown as Blockly.WorkspaceSvg;

        // Register extension A with generator key 'shared_block'
        env.extensionServer.addExtension(
            {
                origin: 'first-party',
                manifest: {
                    manifestVersion: 1,
                    id: 'ext_a',
                    name: 'Extension A',
                    version: '1.0.0',
                    entry: './',
                    contributions: { blocks: true, toolbox: true, generators: ['arduino'] }
                }
            },
            defineExtension({
                manifest: {
                    manifestVersion: 1,
                    id: 'ext_a',
                    name: 'Extension A',
                    version: '1.0.0',
                    entry: './',
                    contributions: { blocks: true, toolbox: true, generators: ['arduino'] }
                },
                origin: 'first-party',
                contributes: {
                    blocks: defineBlocks([]),
                    toolbox: { kind: 'category', name: 'A', contents: [] },
                    generator: {
                        arduino: {
                            shared_block: () => '// Gen A\n'
                        }
                    }
                }
            }) as unknown as FrontendExtension
        );

        // Register extension B with duplicate generator key 'shared_block'
        env.extensionServer.addExtension(
            {
                origin: 'first-party',
                manifest: {
                    manifestVersion: 1,
                    id: 'ext_b',
                    name: 'Extension B',
                    version: '1.0.0',
                    entry: './',
                    contributions: { blocks: true, toolbox: true, generators: ['arduino'] }
                }
            },
            defineExtension({
                manifest: {
                    manifestVersion: 1,
                    id: 'ext_b',
                    name: 'Extension B',
                    version: '1.0.0',
                    entry: './',
                    contributions: { blocks: true, toolbox: true, generators: ['arduino'] }
                },
                origin: 'first-party',
                contributes: {
                    blocks: defineBlocks([]),
                    toolbox: { kind: 'category', name: 'B', contents: [] },
                    generator: {
                        arduino: {
                            shared_block: () => '// Gen B\n'
                        }
                    }
                }
            }) as unknown as FrontendExtension
        );

        await extRuntime.loadExtension('ext_a');
        await extRuntime.activateExtension('ext_a', workspace);

        await extRuntime.loadExtension('ext_b');

        // Activating second extension with colliding key must throw ExtensionError
        await expect(extRuntime.activateExtension('ext_b', workspace)).rejects.toThrow();
    });

    it('TC2.3: should handle rapid sequential activate and deactivate cycles without corrupting registry', async () => {
        const extRuntime = await env.createExtensionRuntime();
        const workspace = env.workspace.getWorkspace() as unknown as Blockly.WorkspaceSvg;

        await extRuntime.loadExtension('io');

        for (let i = 0; i < 5; i++) {
            await extRuntime.activateExtension('io', workspace);
            expect(extRuntime.isExtensionActive('io')).toBe(true);

            await extRuntime.deactivateExtension('io', workspace);
            expect(extRuntime.isExtensionActive('io')).toBe(false);
        }
    });

    it('TC2.4: should successfully activate extension with empty block contribution', async () => {
        const extRuntime = await env.createExtensionRuntime();
        const workspace = env.workspace.getWorkspace() as unknown as Blockly.WorkspaceSvg;

        env.extensionServer.addExtension(
            {
                origin: 'first-party',
                manifest: {
                    manifestVersion: 1,
                    id: 'empty_ext',
                    name: 'Empty Extension',
                    version: '1.0.0',
                    entry: './',
                    contributions: { blocks: true, toolbox: true, generators: ['arduino'] }
                }
            },
            defineExtension({
                manifest: {
                    manifestVersion: 1,
                    id: 'empty_ext',
                    name: 'Empty Extension',
                    version: '1.0.0',
                    entry: './',
                    contributions: { blocks: true, toolbox: true, generators: ['arduino'] }
                },
                origin: 'first-party',
                contributes: {
                    blocks: defineBlocks([]),
                    toolbox: { kind: 'category', name: 'Empty', contents: [] },
                    generator: { arduino: {} }
                }
            }) as unknown as FrontendExtension
        );

        await extRuntime.loadExtension('empty_ext');
        await extRuntime.activateExtension('empty_ext', workspace);

        expect(extRuntime.isExtensionActive('empty_ext')).toBe(true);
    });

    it('TC2.5: should gracefully handle deactivating an extension that is not active', async () => {
        const extRuntime = await env.createExtensionRuntime();
        const workspace = env.workspace.getWorkspace() as unknown as Blockly.WorkspaceSvg;

        await extRuntime.loadExtension('time');
        expect(extRuntime.isExtensionActive('time')).toBe(false);

        // Deactivating non-active extension should succeed gracefully
        await extRuntime.deactivateExtension('time', workspace);
        expect(extRuntime.isExtensionActive('time')).toBe(false);
    });

    it('TC2.6: should return empty library list for extensions without library requirements', async () => {
        const extRuntime = await env.createExtensionRuntime();

        await extRuntime.loadExtension('logic');
        expect(extRuntime.hasLibraries('logic')).toBe(false);
        expect(extRuntime.getLibraries('logic')).toEqual([]);
    });
});
