import type { Transport } from '@ardublocks/link/frontend/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as ArduinoService from '../../src/bindings/ardublocks/packages/arduino-cli/backend/arduinoservice.js';
import { ArduinoClient } from '../../src/frontend/ArduinoClient';

// Mock the wails backend methods
vi.mock('../../src/bindings/ardublocks/packages/arduino-cli/backend/arduinoservice.js', () => ({
    ListPlatforms: vi.fn(),
    InstallPlatform: vi.fn(),
    UninstallPlatform: vi.fn(),
    UpgradeAllPlatforms: vi.fn(),
    ArePlatformsUpgradable: vi.fn()
}));

describe('ArduinoClient Platform Management', () => {
    let client: ArduinoClient;
    let transport: Transport;

    beforeEach(() => {
        vi.clearAllMocks();
        transport = {
            send: vi.fn(),
            onMessage: vi.fn()
        } as unknown as Transport;
        client = new ArduinoClient(transport, { runtime: 'electron' });
    });

    it('should list platforms via wails backend', async () => {
        const mockPlatforms = [{ id: 'arduino:avr', installed: '1.8.6' }];
        vi.mocked(ArduinoService.ListPlatforms).mockResolvedValue(mockPlatforms as unknown as Awaited<ReturnType<typeof ArduinoService.ListPlatforms>>);

        const platforms = await client.listPlatforms();
        expect(ArduinoService.ListPlatforms).toHaveBeenCalled();
        expect(platforms).toEqual(mockPlatforms);
    });

    it('should install a platform via wails backend', async () => {
        vi.mocked(ArduinoService.InstallPlatform).mockResolvedValue(undefined);

        await client.installPlatform('arduino:avr');
        expect(ArduinoService.InstallPlatform).toHaveBeenCalledWith('arduino:avr');
    });

    it('should uninstall a platform via wails backend', async () => {
        vi.mocked(ArduinoService.UninstallPlatform).mockResolvedValue(undefined);

        await client.uninstallPlatform('arduino:avr');
        expect(ArduinoService.UninstallPlatform).toHaveBeenCalledWith('arduino:avr');
    });

    it('should check if platforms are upgradable via wails backend', async () => {
        vi.mocked(ArduinoService.ArePlatformsUpgradable).mockResolvedValue(true);

        const isUpgradable = await client.arePlatformsUpgradable();
        expect(ArduinoService.ArePlatformsUpgradable).toHaveBeenCalled();
        expect(isUpgradable).toBe(true);
    });

    it('should upgrade all platforms via wails backend', async () => {
        vi.mocked(ArduinoService.UpgradeAllPlatforms).mockResolvedValue(undefined);

        await client.upgradeAllPlatforms();
        expect(ArduinoService.UpgradeAllPlatforms).toHaveBeenCalled();
    });
});
