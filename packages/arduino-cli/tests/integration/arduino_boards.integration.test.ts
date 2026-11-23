import type { Transport } from '@ardublocks/link/frontend/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ArduinoClient } from '../../src/frontend/ArduinoClient';

// Mock the Wails endpoints
vi.mock('../../src/bindings/ardublocks/packages/arduino-cli/backend/arduinoservice.js', () => ({
    ListBoards: vi.fn(),
    ListInstalledDevices: vi.fn()
}));

import * as ArduinoService from '../../src/bindings/ardublocks/packages/arduino-cli/backend/arduinoservice.js';

describe('ArduinoClient - Boards Flow (Wails integration)', () => {
    let client: ArduinoClient;
    let mockTransport: Transport;

    beforeEach(() => {
        vi.clearAllMocks();

        // Mock a basic transport for the generic Client constructor
        mockTransport = {
            send: vi.fn(),
            on: vi.fn(),
            off: vi.fn(),
            sendRequest: vi.fn()
        } as unknown as Transport;

        // Initialize with electron runtime to trigger the Wails bypass
        client = new ArduinoClient(mockTransport, { runtime: 'electron' });
    });

    it('should successfully list boards using the Wails ListBoards endpoint', async () => {
        const mockBoards = [
            {
                port: '/dev/ttyUSB0',
                hardware_id: 'USB_VID_1234',
                protocol: 'serial',
                properties: {},
                matching: [{ name: 'Arduino Uno', fqbn: 'arduino:avr:uno' }]
            }
        ];

        vi.mocked(ArduinoService.ListBoards).mockResolvedValue(mockBoards as unknown as Awaited<ReturnType<typeof ArduinoService.ListBoards>>);

        const result = await client.listBoards();

        expect(ArduinoService.ListBoards).toHaveBeenCalledOnce();
        expect(result).toEqual(mockBoards);
        // Verify transport was NOT called since it bypassed to Wails
        expect(mockTransport.sendRequest).not.toHaveBeenCalled();
    });

    it('should successfully list installed devices using the Wails ListInstalledDevices endpoint', async () => {
        const mockDevices = [{ name: 'Arduino Uno', fqbn: 'arduino:avr:uno' }];

        vi.mocked(ArduinoService.ListInstalledDevices).mockResolvedValue(mockDevices as unknown as Awaited<ReturnType<typeof ArduinoService.ListInstalledDevices>>);

        const result = await client.listInstalledDevices();

        expect(ArduinoService.ListInstalledDevices).toHaveBeenCalledOnce();
        expect(result).toEqual(mockDevices);
        // Verify transport was NOT called since it bypassed to Wails
        expect(mockTransport.sendRequest).not.toHaveBeenCalled();
    });
});
