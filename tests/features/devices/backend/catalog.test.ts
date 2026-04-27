import { DeviceCatalogService } from '@/features/devices/backend';

describe('DeviceCatalogService', () => {
    test('loads built-in device definitions', async () => {
        const catalog = new DeviceCatalogService();
        await catalog.loadAll();

        const devices = await catalog.listDeviceFqbns();
        expect(devices).toContain('arduino:avr:uno');
        expect(devices).toContain('arduino:avr:nano');
    });
});
