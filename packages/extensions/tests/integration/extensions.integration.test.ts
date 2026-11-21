import { beforeEach, describe, expect, it } from 'vitest';
import { MockWailsIPCBridge } from '../../../../tests/harness/ipc-bridge.js';
import { VirtualExtensionServer } from '../../../../tests/harness/virtual-extension-server.js';
import { ExtensionClient } from '../../src/frontend/ExtensionClient.js';
import type { FrontendExtension } from '../../src/frontend/types.js';
import { defineExtension } from '../../src/sdk.js';

describe('ExtensionClient Integration (Virtual Harness)', () => {
    let bridge: MockWailsIPCBridge;
    let virtualServer: VirtualExtensionServer;
    let client: ExtensionClient;

    beforeEach(() => {
        bridge = new MockWailsIPCBridge();
        virtualServer = new VirtualExtensionServer(bridge);
        client = new ExtensionClient();
    });

    it('lists registered extensions from virtual server catalog', async () => {
        const list = await client.list();
        expect(list.length).toBeGreaterThanOrEqual(5);

        const ids = list.map(e => e.manifest.id);
        expect(ids).toContain('logic');
        expect(ids).toContain('loops');
        expect(ids).toContain('math');
        expect(ids).toContain('io');
        expect(ids).toContain('servo');
    });

    it('reloads extensions without error', async () => {
        await expect(client.reload()).resolves.not.toThrow();
    });

    it('reflects dynamically added extensions in list()', async () => {
        const customEntry = {
            origin: 'third-party' as const,
            manifest: {
                manifestVersion: 1,
                id: 'custom-sensor',
                name: 'Custom Sensor Extension',
                version: '1.0.0',
                entry: './',
                contributions: { blocks: true, toolbox: true, generators: ['arduino'] }
            }
        };

        const customModule = defineExtension({
            manifest: customEntry.manifest,
            origin: 'third-party',
            contributes: {
                blocks: {},
                toolbox: { kind: 'category', name: 'Custom Sensor', contents: [] },
                generator: { arduino: {} }
            }
        });

        virtualServer.addExtension(customEntry, customModule as unknown as FrontendExtension);

        const list = await client.list();
        const found = list.find(e => e.manifest.id === 'custom-sensor');
        expect(found).toBeDefined();
        expect(found.manifest.name).toBe('Custom Sensor Extension');
    });

    it('verifies extension manifests contain required contribution metadata', async () => {
        const list = await client.list();
        for (const ext of list) {
            expect(ext.manifest.manifestVersion).toBe(1);
            expect(ext.manifest.id).toBeDefined();
            expect(ext.manifest.contributions).toBeDefined();
            expect(Array.isArray(ext.manifest.contributions.generators)).toBe(true);
        }
    });
});
