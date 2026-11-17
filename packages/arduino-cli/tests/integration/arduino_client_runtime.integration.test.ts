import { describe, it, expect, beforeEach } from 'vitest';
import { ArduinoClient } from '../../src/frontend/ArduinoClient.js';
import { ArduinoRuntime } from '../../src/frontend/ArduinoRuntime.js';
import { MockWailsIPCBridge } from '../../../../tests/harness/ipc-bridge.js';
import { VirtualArduinoCLI } from '../../../../tests/harness/virtual-arduino-cli.js';

describe('ArduinoClient & ArduinoRuntime Operations (Virtual Harness)', () => {
    let bridge: MockWailsIPCBridge;
    let virtualCLI: VirtualArduinoCLI;
    let client: ArduinoClient;
    let runtime: ArduinoRuntime;

    beforeEach(async () => {
        bridge = new MockWailsIPCBridge();
        virtualCLI = new VirtualArduinoCLI(bridge);
        client = new ArduinoClient();
        runtime = new ArduinoRuntime();
    });

    describe('Initialization & Status', () => {
        it('initializes and checks readiness', async () => {
            await runtime.init({ serialPort: '/dev/ttyACM0', baudRate: 115200 });
            expect(virtualCLI.isInitialized()).toBe(true);

            const isReady = await client.isReady();
            expect(isReady).toBe(true);

            const version = await runtime.getVersion();
            expect(version).toBe('0.35.3');
        });
    });

    describe('Compilation & Upload Operations', () => {
        it('compiles code via runtime', async () => {
            const board = { name: 'Uno', fqbn: 'arduino:avr:uno' };
            const buildPath = await runtime.compileCode('void setup() {} void loop() {}', board);

            expect(buildPath).toMatch(/^\/tmp\/ardublocks-sketch-/);
            expect(virtualCLI.getCompileCount()).toBe(1);
        });

        it('uploads code via runtime in Wails mode', async () => {
            const board = { name: 'Uno', fqbn: 'arduino:avr:uno', address: '/dev/ttyACM0' };
            await runtime.uploadCode('/tmp/sketch.hex', board as any);

            expect(virtualCLI.getUploadCount()).toBe(1);
        });
    });

    describe('Serial Monitor Operations', () => {
        it('registers serial data listener and opens serial', async () => {
            const received: string[] = [];
            runtime.onSerialDataRecieved((data: string) => {
                received.push(data);
            });

            await runtime.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 9600 });
            expect(await runtime.isSerialOpen()).toBe(true);
            expect(virtualCLI.getActiveSerialBaudRate()).toBe(9600);

            await runtime.sendSerial('HELLO\n');
            expect(virtualCLI.getTxHistory()).toContain('HELLO\n');

            virtualCLI.emitSerialData('INCOMING_DATA\n');
            expect(received).toContain('INCOMING_DATA\n');

            await runtime.updateBaudRate(115200);
            expect(virtualCLI.getActiveSerialBaudRate()).toBe(115200);

            await runtime.closeSerial();
            expect(await runtime.isSerialOpen()).toBe(false);
        });
    });

    describe('Platforms & Libraries Operations', () => {
        it('executes platform management methods', async () => {
            const platforms = await runtime.listPlatforms();
            expect(platforms.length).toBeGreaterThanOrEqual(2);

            await runtime.installPlatform('arduino:samd');
            expect(await runtime.listPlatforms()).toEqual(
                expect.arrayContaining([expect.objectContaining({ id: 'arduino:samd', installed: true })])
            );

            await runtime.uninstallPlatform('arduino:samd');
            expect(await runtime.listPlatforms()).toEqual(
                expect.arrayContaining([expect.objectContaining({ id: 'arduino:samd', installed: false })])
            );

            expect(await runtime.arePlatformsUpgradable()).toBe(false);
            await expect(runtime.upgradeAllPlatforms()).resolves.not.toThrow();
        });

        it('executes library management methods', async () => {
            const libs = await runtime.listLibraries();
            expect(libs.some((l: any) => l.name === 'Servo')).toBe(true);

            await runtime.installLibrary('DHT_sensor_library', '1.4.4');
            const updatedLibs = await runtime.listLibraries();
            expect(updatedLibs.some((l: any) => l.name === 'DHT_sensor_library')).toBe(true);

            await runtime.uninstallLibrary('DHT_sensor_library');
            const finalLibs = await runtime.listLibraries();
            expect(finalLibs.some((l: any) => l.name === 'DHT_sensor_library')).toBe(false);
        });

        it('executes board and device discovery', async () => {
            const boards = await runtime.listBoards();
            expect(boards.length).toBeGreaterThanOrEqual(1);

            const devices = await runtime.listInstalledDevices();
            expect(devices.length).toBeGreaterThanOrEqual(1);
        });
    });
});
