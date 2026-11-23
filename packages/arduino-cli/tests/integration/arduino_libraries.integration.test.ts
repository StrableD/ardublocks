import type { Transport } from '@ardublocks/link/frontend/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as ArduinoService from '../../src/bindings/ardublocks/packages/arduino-cli/backend/arduinoservice.js';
import { ArduinoClient } from '../../src/frontend/ArduinoClient';

// Mock the wails backend methods
vi.mock('../../src/bindings/ardublocks/packages/arduino-cli/backend/arduinoservice.js', () => ({
    ListLibraries: vi.fn(),
    InstallLibrary: vi.fn(),
    UninstallLibrary: vi.fn(),
    UpgradeAllLibraries: vi.fn(),
    AreLibrariesUpgradable: vi.fn()
}));

describe('ArduinoClient Library Management', () => {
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

    it('should list libraries via wails backend', async () => {
        const mockLibraries = [{ name: 'Servo', version: '1.1.8' }];
        vi.mocked(ArduinoService.ListLibraries).mockResolvedValue(mockLibraries as unknown as Awaited<ReturnType<typeof ArduinoService.ListLibraries>>);

        const libs = await client.listLibraries();
        expect(ArduinoService.ListLibraries).toHaveBeenCalled();
        expect(libs).toEqual(mockLibraries);
    });

    it('should install a library via wails backend', async () => {
        vi.mocked(ArduinoService.InstallLibrary).mockResolvedValue(undefined);

        await client.installLibrary('Servo', '1.1.8');
        expect(ArduinoService.InstallLibrary).toHaveBeenCalledWith('Servo', '1.1.8');
    });

    it('should install a library without version via wails backend', async () => {
        vi.mocked(ArduinoService.InstallLibrary).mockResolvedValue(undefined);

        await client.installLibrary('Servo');
        expect(ArduinoService.InstallLibrary).toHaveBeenCalledWith('Servo', '');
    });

    it('should uninstall a library via wails backend', async () => {
        vi.mocked(ArduinoService.UninstallLibrary).mockResolvedValue(undefined);

        await client.uninstallLibrary('Servo');
        expect(ArduinoService.UninstallLibrary).toHaveBeenCalledWith('Servo');
    });

    it('should check if libraries are upgradable via wails backend', async () => {
        vi.mocked(ArduinoService.AreLibrariesUpgradable).mockResolvedValue(true);

        const isUpgradable = await client.areLibrariesUpgradable();
        expect(ArduinoService.AreLibrariesUpgradable).toHaveBeenCalled();
        expect(isUpgradable).toBe(true);
    });

    it('should upgrade all libraries via wails backend', async () => {
        vi.mocked(ArduinoService.UpgradeAllLibraries).mockResolvedValue(undefined);

        await client.upgradeAllLibraries();
        expect(ArduinoService.UpgradeAllLibraries).toHaveBeenCalled();
    });
});
