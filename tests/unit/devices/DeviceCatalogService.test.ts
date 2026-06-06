import '@tests/mocks/features/backendUtilsRoots';
import { DeviceCatalogService } from '@src/features/devices/backend/DeviceCatalogService';
import { resolve } from 'path';
import { logger } from '@src/features';
import { getBuiltinRoots } from '@src/features/backendUtils';

jest.requireMock('@src/features/backendUtils');

describe('DeviceCatalogService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('should load devices from all roots', async () => {
        const service = new DeviceCatalogService();
        await service.loadAll();

        const fqbns = await service.listDeviceFqbns();
        expect(fqbns).toEqual(['test:builtin:device1', 'test:firstParty:device2', 'test:third-party:device3']);
    });

    it('should return device by fqbn', async () => {
        const service = new DeviceCatalogService();
        await service.loadAll();

        const device = await service.getDeviceByFqbn('test:builtin:device1');
        expect(device).toBeDefined();
        expect(device).toMatchObject({});
    });

    it('should return null for non-existing fqbn', async () => {
        const service = new DeviceCatalogService();
        await service.loadAll();

        const device = await service.getDeviceByFqbn('non:existing:device');
        expect(device).toBeNull();
    });

    it('should add new root and load devices from it', async () => {
        const service = new DeviceCatalogService();
        await service.loadAll();

        const newRoot = resolve(__dirname, 'test-new-root');

        await service.addRoot(newRoot);

        const fqbns = await service.listDeviceFqbns();
        expect(fqbns).toContain('test:newRoot:device4');
    });

    it('should handle wrong path silently', async () => {
        const service = new DeviceCatalogService();

        // Simulate an error in one of the roots by adding a non-existing root
        const nonExistingRoot = resolve(__dirname, 'non-existing-root');
        await service.addRoot(nonExistingRoot);

        // The service should still return devices from the valid roots
        const fqbns = service.listDeviceFqbns();
        expect(fqbns).resolves.toEqual(['test:builtin:device1', 'test:firstParty:device2', 'test:third-party:device3']);
    });

    it('should handle invalid device definitions gracefully', async () => {
        const service = new DeviceCatalogService();
        const spiedLogger = jest.spyOn(logger, 'warn');
        const invalidRoot = resolve(__dirname, 'test-invalid-root');
        await service.addRoot(invalidRoot);

        const fqbns = await service.listDeviceFqbns();
        expect(fqbns).toEqual(['test:builtin:device1', 'test:firstParty:device2', 'test:third-party:device3']);
        expect(spiedLogger).toHaveBeenCalledWith(
            expect.stringContaining('Skipping invalid device definition'),
            expect.objectContaining({ definitionFolder: resolve(invalidRoot, 'test') })
        );
        expect(spiedLogger).toHaveBeenCalledTimes(1);
    });

    it('should throw error on mismatching fqbn to device path', async () => {
        const service = new DeviceCatalogService();
        const spiedLogger = jest.spyOn(logger, 'warn');
        const mismatchingRoot = resolve(__dirname, 'test-missmatching-root');
        await service.addRoot(mismatchingRoot);

        const fqbns = await service.listDeviceFqbns();
        expect(fqbns).toEqual(['test:builtin:device1', 'test:firstParty:device2', 'test:third-party:device3']);
        expect(spiedLogger).toHaveBeenCalledWith(
            expect.stringContaining('Skipping invalid device definition'),
            expect.objectContaining({ definitionFolder: resolve(mismatchingRoot, 'test', 'missmatch', 'device') })
        );
        expect(spiedLogger).toHaveBeenCalledTimes(1);
    });

    it('should not reload if addRoot is called with an already loaded root', async () => {
        const service = new DeviceCatalogService();
        await service.loadAll();
        const spyLoadAll = jest.spyOn(service, 'loadAll');

        const existingRoot = getBuiltinRoots('devices')[0];
        await service.addRoot(existingRoot);

        expect(spyLoadAll).toHaveBeenCalledTimes(0);
    });
});
