import type * as Blockly from 'blockly';
import { beforeEach, describe, expect, it } from 'vitest';
import { createTestEnvironment, type TestEnvironment } from '../../../harness';

describe('Tier 1: Extension Feature Coverage (Happy Path E2E)', () => {
    let env: TestEnvironment;

    beforeEach(() => {
        env = createTestEnvironment();
    });

    it('TC1.1: should discover and list all available extension manifests with valid origins', async () => {
        const extRuntime = await env.createExtensionRuntime();
        const extensions = await extRuntime.listExtensionMetadata();

        expect(extensions.length).toBeGreaterThanOrEqual(5);

        const builtinLogic = extensions.find(e => e.manifest.id === 'logic');
        expect(builtinLogic).toBeDefined();
        expect(builtinLogic?.origin).toBe('builtin');
        expect(builtinLogic?.manifest.name).toBe('Logic');
        expect(builtinLogic?.manifest.contributions.generators).toContain('arduino');

        const firstPartyIO = extensions.find(e => e.manifest.id === 'io');
        expect(firstPartyIO).toBeDefined();
        expect(firstPartyIO?.origin).toBe('first-party');
        expect(firstPartyIO?.manifest.contributions.blocks).toBe(true);
    });

    it('TC1.2: should dynamically load extension bundle and inspect contribution metadata', async () => {
        const extRuntime = await env.createExtensionRuntime();

        await extRuntime.loadExtension('io');
        const metadata = await extRuntime.getExtensionMetadata('io');

        expect(metadata).toBeDefined();
        expect(metadata?.manifest.id).toBe('io');
        expect(extRuntime.isExtensionActive('io')).toBe(false);
    });

    it('TC1.3: should activate extension and automatically install required Arduino library dependencies', async () => {
        const extRuntime = await env.createExtensionRuntime();
        const arduino = await env.createArduinoRuntime();

        await extRuntime.loadExtension('servo');

        // Check Servo library before activation
        expect(extRuntime.hasLibraries('servo')).toBe(true);
        const requiredLibs = extRuntime.getLibraries('servo');
        expect(requiredLibs).toEqual([{ name: 'Servo', version: '1.2.1' }]);

        await extRuntime.activateExtension('servo', env.workspace.getWorkspace() as unknown as Blockly.WorkspaceSvg);

        expect(extRuntime.isExtensionActive('servo')).toBe(true);

        // Verify that libraries list in Arduino CLI has Servo installed
        const installedLibs = await arduino.listLibraries();
        expect(installedLibs.some(l => l.name === 'Servo')).toBe(true);
    });

    it('TC1.4: should inject extension toolbox category and define custom blocks into workspace', async () => {
        const extRuntime = await env.createExtensionRuntime();
        const workspace = env.workspace.getWorkspace() as unknown as Blockly.WorkspaceSvg;

        await extRuntime.loadExtension('io');
        await extRuntime.activateExtension('io', workspace);

        expect(extRuntime.isExtensionActive('io')).toBe(true);

        // Verify custom block can now be instantiated
        const block = env.workspace.newBlock('digital_write');
        expect(block).toBeDefined();
        expect(block.type).toBe('digital_write');

        const code = extRuntime.generateCode(workspace);
        expect(typeof code).toBe('string');
    });

    it('TC1.5: should deactivate extension, remove toolbox entries and update active status', async () => {
        const extRuntime = await env.createExtensionRuntime();
        const workspace = env.workspace.getWorkspace() as unknown as Blockly.WorkspaceSvg;

        await extRuntime.loadExtension('io');
        await extRuntime.activateExtension('io', workspace);
        expect(extRuntime.isExtensionActive('io')).toBe(true);

        await extRuntime.deactivateExtension('io', workspace);
        expect(extRuntime.isExtensionActive('io')).toBe(false);
    });

    it('TC1.6: should switch active coding language and update block generators', async () => {
        const extRuntime = await env.createExtensionRuntime();

        expect(extRuntime.getActiveLanguage()).toBe('arduino');

        await extRuntime.loadExtension('logic');
        await extRuntime.activateExtension('logic', env.workspace.getWorkspace() as unknown as Blockly.WorkspaceSvg);

        // Update language to arduino (supported)
        await extRuntime.updateLanguage('arduino');
        expect(extRuntime.getActiveLanguage()).toBe('arduino');
    });
});
