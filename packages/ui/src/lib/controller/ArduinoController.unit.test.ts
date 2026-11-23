import type { Board, Port } from '@ardublocks/arduino-cli';
import type { ArduinoRuntime } from '@ardublocks/arduino-cli/frontend';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ArduinoController } from './ArduinoController';
import { EventBus } from './EventBus';

describe('ArduinoController Unit Tests', () => {
    let mockRuntime: Partial<ArduinoRuntime>;
    let serialCallback: (data: string) => void;
    let eventBus: EventBus;
    let controller: ArduinoController;

    beforeEach(() => {
        eventBus = new EventBus();
        mockRuntime = {
            onSerialDataRecieved: vi.fn(cb => {
                serialCallback = cb;
            }),
            compileCode: vi.fn().mockResolvedValue('/tmp/build/sketch.hex'),
            uploadCode: vi.fn().mockResolvedValue(undefined),
            isReady: vi.fn().mockResolvedValue(true),
            openSerial: vi.fn().mockResolvedValue(undefined),
            closeSerial: vi.fn().mockResolvedValue(undefined),
            sendSerial: vi.fn().mockResolvedValue(undefined),
            listLibraries: vi.fn().mockResolvedValue([]),
            installLibrary: vi.fn().mockResolvedValue(undefined),
            uninstallLibrary: vi.fn().mockResolvedValue(undefined),
            areLibrariesUpgradable: vi.fn().mockResolvedValue(false),
            upgradeAllLibraries: vi.fn().mockResolvedValue(undefined),
            listPlatforms: vi.fn().mockResolvedValue([]),
            installPlatform: vi.fn().mockResolvedValue(undefined),
            uninstallPlatform: vi.fn().mockResolvedValue(undefined),
            arePlatformsUpgradable: vi.fn().mockResolvedValue(false),
            upgradeAllPlatforms: vi.fn().mockResolvedValue(undefined)
        };

        controller = new ArduinoController(mockRuntime as ArduinoRuntime, eventBus);
    });

    describe('Serial Monitor Operations', () => {
        it('forwards serial data from runtime to eventBus', () => {
            const spy = vi.fn();
            eventBus.on('serialDataReceived', spy);

            serialCallback('Hello from Serial\n');

            expect(spy).toHaveBeenCalledWith('Hello from Serial\n');
        });

        it('opens serial connection and hooks up onData listener', async () => {
            const onData = vi.fn();
            await controller.openSerial(onData, { serialPort: '/dev/ttyUSB0', baudRate: 115200 });

            expect(mockRuntime.openSerial).toHaveBeenCalledWith({ serialPort: '/dev/ttyUSB0', baudRate: 115200 });

            serialCallback('Chunk 1');
            expect(onData).toHaveBeenCalledWith('Chunk 1');
        });

        it('closes serial connection', async () => {
            await controller.closeSerial();
            expect(mockRuntime.closeSerial).toHaveBeenCalled();
        });

        it('sends data over serial', async () => {
            await controller.sendSerial('PING\n');
            expect(mockRuntime.sendSerial).toHaveBeenCalledWith('PING\n');
        });
    });

    describe('Compilation and Upload', () => {
        it('compiles code with target board', async () => {
            const board: Board = { fqbn: 'arduino:avr:uno', name: 'Arduino Uno' } as unknown as Board;
            const res = await controller.compile('void setup() {}', board);

            expect(res).toBe('/tmp/build/sketch.hex');
            expect(mockRuntime.compileCode).toHaveBeenCalledWith('void setup() {}', board);
        });

        it('uploads compiled binary to board and port', async () => {
            const boardWithPort: Board & Port = { fqbn: 'arduino:avr:uno', port: '/dev/ttyACM0' } as unknown as Board & Port;
            await controller.upload('/tmp/build/sketch.hex', boardWithPort);

            expect(mockRuntime.uploadCode).toHaveBeenCalledWith('/tmp/build/sketch.hex', boardWithPort);
        });

        it('checks if backend is ready', async () => {
            const ready = await controller.isReady();
            expect(ready).toBe(true);
            expect(mockRuntime.isReady).toHaveBeenCalled();
        });
    });

    describe('Library Operations', () => {
        it('lists, installs, and uninstalls libraries', async () => {
            await controller.listLibraries();
            expect(mockRuntime.listLibraries).toHaveBeenCalled();

            await controller.installLibrary('Servo', '1.2.0');
            expect(mockRuntime.installLibrary).toHaveBeenCalledWith('Servo', '1.2.0');

            await controller.uninstallLibrary('Servo');
            expect(mockRuntime.uninstallLibrary).toHaveBeenCalledWith('Servo');
        });

        it('checks and triggers library upgrades', async () => {
            await controller.areLibrariesUpgradable();
            expect(mockRuntime.areLibrariesUpgradable).toHaveBeenCalled();

            await controller.upgradeAllLibraries();
            expect(mockRuntime.upgradeAllLibraries).toHaveBeenCalled();
        });
    });

    describe('Platform Operations', () => {
        it('lists platforms and upgrades them', async () => {
            await controller.listPlatforms();
            expect(mockRuntime.listPlatforms).toHaveBeenCalled();

            await controller.arePlatformsUpgradable();
            expect(mockRuntime.arePlatformsUpgradable).toHaveBeenCalled();

            await controller.upgradeAllPlatforms();
            expect(mockRuntime.upgradeAllPlatforms).toHaveBeenCalled();
        });

        it('parses multi-colon FQBN when installing platform', async () => {
            await controller.installPlatform('arduino:avr:uno');
            expect(mockRuntime.installPlatform).toHaveBeenCalledWith('arduino:avr');

            await controller.installPlatform('esp32:esp32');
            expect(mockRuntime.installPlatform).toHaveBeenCalledWith('esp32:esp32');
        });

        it('uninstalls platform by short name or parsed FQBN', async () => {
            await controller.uninstallPlatform('arduino:avr');
            expect(mockRuntime.uninstallPlatform).toHaveBeenCalledWith('arduino:avr');

            await controller.uninstallPlatform('arduino:avr:nano');
            expect(mockRuntime.uninstallPlatform).toHaveBeenCalledWith('arduino:avr');
        });
    });
});
