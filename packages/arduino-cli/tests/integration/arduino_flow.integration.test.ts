import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as ArduinoService from '../../src/bindings/ardublocks/packages/arduino-cli/backend/arduinoservice.js';
import { ArduinoClient } from '../../src/frontend/ArduinoClient';

// Mock the wails bindings
vi.mock('../../src/bindings/ardublocks/packages/arduino-cli/backend/arduinoservice.js', () => ({
    Init: vi.fn(),
    GetVersion: vi.fn()
}));

describe('ArduinoClient Integration (Electron Wails Flow)', () => {
    let client: ArduinoClient;

    beforeEach(() => {
        vi.clearAllMocks();
        // Create client with 'electron' runtime to trigger the Wails flow
        client = new ArduinoClient(undefined, { runtime: 'electron' });
    });

    it('should call Wails ArduinoService.Init() when init() is invoked', async () => {
        vi.mocked(ArduinoService.Init).mockResolvedValueOnce();

        await client.init();

        expect(ArduinoService.Init).toHaveBeenCalledTimes(1);
    });

    it('should call Wails ArduinoService.GetVersion() when getVersion() is invoked', async () => {
        const mockVersion = '1.5.1';
        vi.mocked(ArduinoService.GetVersion).mockResolvedValueOnce(mockVersion);

        const version = await client.getVersion();

        expect(ArduinoService.GetVersion).toHaveBeenCalledTimes(1);
        expect(version).toBe(mockVersion);
    });
});
