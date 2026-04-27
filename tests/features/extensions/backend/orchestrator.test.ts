import { ExtensionBackendOrchestrator } from '@/features/extensions/backend';
import { ExtensionRegistry } from '@/features/extensions';

describe('ExtensionBackendOrchestrator', () => {
    afterEach(() => {
        ExtensionRegistry.getInstance().clear();
    });

    test('registers built-in extensions from the filesystem catalog', async () => {
        const orchestrator = new ExtensionBackendOrchestrator();
        await orchestrator.processExtensions();

        const registry = ExtensionRegistry.getInstance();
        expect(registry.list().length).toBeGreaterThanOrEqual(2);
        expect(registry.hasId('builtin.common.blocks')).toBe(true);
        expect(registry.hasId('builtin.arduino.io')).toBe(true);
    });
});
