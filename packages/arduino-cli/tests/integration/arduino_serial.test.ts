import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ArduinoClient } from '../../src/frontend/ArduinoClient.js';
import * as ArduinoService from '../../src/bindings/ardublocks/packages/arduino-cli/backend/arduinoservice.js';

vi.mock('../../src/bindings/ardublocks/packages/arduino-cli/backend/arduinoservice.js', () => {
    return {
        OpenSerial: vi.fn(),
        CloseSerial: vi.fn(),
        SendSerial: vi.fn(),
        IsSerialOpen: vi.fn(),
        UpdateBaudRate: vi.fn()
    };
});

describe('Arduino Serial Communication Integration', () => {
    let client: ArduinoClient;

    beforeEach(() => {
        vi.clearAllMocks();
        client = new ArduinoClient({} as any, { runtime: 'electron' });
        // @ts-ignore
        global.window = { wails: { Events: { On: vi.fn() } } };
    });

    it('should open serial', async () => {
        vi.mocked(ArduinoService.OpenSerial).mockResolvedValue(undefined);
        await client.openSerial({ serialPort: 'COM3', baudRate: 115200 });
        expect(ArduinoService.OpenSerial).toHaveBeenCalledWith('COM3', 115200);
        // @ts-ignore
        expect(global.window.wails.Events.On).toHaveBeenCalledWith('serial-data', expect.any(Function));
    });

    it('should close serial', async () => {
        vi.mocked(ArduinoService.CloseSerial).mockResolvedValue(undefined);
        await client.closeSerial();
        expect(ArduinoService.CloseSerial).toHaveBeenCalled();
    });

    it('should send serial data', async () => {
        vi.mocked(ArduinoService.SendSerial).mockResolvedValue(undefined);
        await client.sendSerial('hello');
        expect(ArduinoService.SendSerial).toHaveBeenCalledWith('hello');
    });

    it('should check if serial is open', async () => {
        vi.mocked(ArduinoService.IsSerialOpen).mockResolvedValue(true);
        const isOpen = await client.isSerialOpen();
        expect(isOpen).toBe(true);
        expect(ArduinoService.IsSerialOpen).toHaveBeenCalled();
    });

    it('should update baud rate', async () => {
        vi.mocked(ArduinoService.UpdateBaudRate).mockResolvedValue(undefined);
        await client.updateBaudRate(9600);
        expect(ArduinoService.UpdateBaudRate).toHaveBeenCalledWith(9600);
    });
});
