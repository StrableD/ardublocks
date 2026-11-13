import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ArduinoClient } from '../../src/frontend/ArduinoClient.js';
import * as ArduinoService from '../../src/bindings/ardublocks/packages/arduino-cli/backend/arduinoservice.js';
import type { Board } from '../../src/types.js';

vi.mock('../../src/bindings/ardublocks/packages/arduino-cli/backend/arduinoservice.js', () => {
    return {
        CompileCode: vi.fn(),
        UploadCode: vi.fn()
    };
});

describe('Arduino Compile and Upload Integration', () => {
    let client: ArduinoClient;
    const mockBoard: Board = { name: 'Uno', fqbn: 'arduino:avr:uno' };

    beforeEach(() => {
        vi.clearAllMocks();
        client = new ArduinoClient({} as any, { runtime: 'electron' });
    });

    it('should compile code', async () => {
        vi.mocked(ArduinoService.CompileCode).mockResolvedValue('/tmp/sketch');
        const res = await client.compileCode('void setup() {} void loop() {}', mockBoard);
        expect(res).toBe('/tmp/sketch');
        expect(ArduinoService.CompileCode).toHaveBeenCalledWith('void setup() {} void loop() {}', mockBoard);
    });

    it('should upload code', async () => {
        vi.mocked(ArduinoService.UploadCode).mockResolvedValue(undefined);
        await client.uploadCode('/tmp/sketch', { ...mockBoard, port: 'COM3', address: 'COM3' } as any);
        expect(ArduinoService.UploadCode).toHaveBeenCalledWith('/tmp/sketch', { ...mockBoard, port: 'COM3', address: 'COM3' }, 'COM3');
    });
});
