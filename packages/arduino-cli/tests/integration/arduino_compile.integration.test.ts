import { describe, expect, it, beforeEach } from 'vitest';
import { ArduinoClient } from '../../src/frontend/ArduinoClient.js';
import type { Board } from '../../src/types.js';
import { MockWailsIPCBridge } from '../../../../tests/harness/ipc-bridge.js';
import { VirtualArduinoCLI } from '../../../../tests/harness/virtual-arduino-cli.js';

describe('Arduino Compile Integration (Virtual Harness)', () => {
    let bridge: MockWailsIPCBridge;
    let virtualCLI: VirtualArduinoCLI;
    let client: ArduinoClient;

    const unoBoard: Board = { name: 'Arduino Uno', fqbn: 'arduino:avr:uno' };
    const esp32Board: Board = { name: 'ESP32 Dev Module', fqbn: 'esp32:esp32:esp32' };

    beforeEach(async () => {
        bridge = new MockWailsIPCBridge();
        virtualCLI = new VirtualArduinoCLI(bridge);
        client = new ArduinoClient();
        await client.init();
    });

    it('compiles valid sketch code for Arduino Uno and returns temporary build directory', async () => {
        const sketch = 'void setup() { pinMode(13, OUTPUT); }\nvoid loop() { digitalWrite(13, HIGH); }';
        const buildPath = await client.compileCode(sketch, unoBoard);

        expect(buildPath).toMatch(/^\/tmp\/ardublocks-sketch-/);
        expect(virtualCLI.getCompileCount()).toBe(1);
        expect(virtualCLI.getLastBuildDir()).toBe(buildPath);
    });

    it('compiles valid sketch for ESP32 and tracks compile count', async () => {
        const sketch = 'void setup() { Serial.begin(115200); }\nvoid loop() {}';
        const buildPath = await client.compileCode(sketch, esp32Board);

        expect(buildPath).toMatch(/^\/tmp\/ardublocks-sketch-/);
        expect(virtualCLI.getCompileCount()).toBe(1);
    });

    it('throws error when compiling for board with missing FQBN', async () => {
        await expect(client.compileCode('void setup(){}', { name: 'Unknown' } as any))
            .rejects
            .toThrow('Target board FQBN is required for compilation');
    });

    it('throws error when compiling for uninstalled platform', async () => {
        const uninstalledBoard: Board = { name: 'Arduino MKR1000', fqbn: 'arduino:samd:mkr1000' };
        await expect(client.compileCode('void setup(){}', uninstalledBoard))
            .rejects
            .toThrow("Platform 'arduino:samd' is not installed");
    });

    it('propagates compiler syntax errors from backend', async () => {
        const invalidSketch = 'void setup() { SYNTAX_ERROR }';
        await expect(client.compileCode(invalidSketch, unoBoard))
            .rejects
            .toThrow(/Compilation error/);
    });

    it('fails when sketch includes missing/uninstalled library header', async () => {
        const sketchWithMissingLib = '#include <NonExistentLib.h>\nvoid setup(){}\nvoid loop(){}';
        await expect(client.compileCode(sketchWithMissingLib, unoBoard))
            .rejects
            .toThrow(/NonExistentLib\.h: No such file or directory/);
    });

    it('succeeds when sketch includes an installed library header', async () => {
        const sketchWithInstalledLib = '#include <Servo.h>\nServo myservo;\nvoid setup(){}\nvoid loop(){}';
        const buildPath = await client.compileCode(sketchWithInstalledLib, unoBoard);

        expect(buildPath).toMatch(/^\/tmp\/ardublocks-sketch-/);
        expect(virtualCLI.getCompileCount()).toBe(1);
    });
});
