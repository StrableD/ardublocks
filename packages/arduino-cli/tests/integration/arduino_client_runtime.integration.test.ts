import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as ArduinoService from '../../src/bindings/ardublocks/packages/arduino-cli/backend/arduinoservice';

vi.mock('../../src/bindings/ardublocks/packages/arduino-cli/backend/arduinoservice', () => ({
    Init: vi.fn().mockResolvedValue(undefined),
    IsReady: vi.fn().mockResolvedValue(true),
    GetVersion: vi.fn().mockResolvedValue('1.5.0'),
    CompileCode: vi.fn().mockResolvedValue('/tmp/sketch.hex'),
    UploadCode: vi.fn().mockResolvedValue(undefined),
    ListBoards: vi.fn().mockResolvedValue([{ port: '/dev/ttyACM0', matching: [] }]),
    ListInstalledDevices: vi.fn().mockResolvedValue([{ fqbn: 'arduino:avr:uno' }]),
    OpenSerial: vi.fn().mockResolvedValue(undefined),
    CloseSerial: vi.fn().mockResolvedValue(undefined),
    SendSerial: vi.fn().mockResolvedValue(undefined),
    IsSerialOpen: vi.fn().mockResolvedValue(true),
    UpdateBaudRate: vi.fn().mockResolvedValue(undefined),
    ListPlatforms: vi.fn().mockResolvedValue([]),
    InstallPlatform: vi.fn().mockResolvedValue(undefined),
    UninstallPlatform: vi.fn().mockResolvedValue(undefined),
    ArePlatformsUpgradable: vi.fn().mockResolvedValue(false),
    UpgradeAllPlatforms: vi.fn().mockResolvedValue(undefined),
    ListLibraries: vi.fn().mockResolvedValue([]),
    InstallLibrary: vi.fn().mockResolvedValue(undefined),
    UninstallLibrary: vi.fn().mockResolvedValue(undefined),
    AreLibrariesUpgradable: vi.fn().mockResolvedValue(false),
    UpgradeAllLibraries: vi.fn().mockResolvedValue(undefined)
}));

import { ArduinoClient } from '../../src/frontend/ArduinoClient';
import { ArduinoRuntime } from '../../src/frontend/ArduinoRuntime';

describe('ArduinoClient & ArduinoRuntime Complete Operations', () => {
    let client: ArduinoClient;
    let runtime: ArduinoRuntime;

    beforeEach(() => {
        vi.clearAllMocks();
        // Mock Wails environment
        (globalThis as any).window = {
            wails: {
                Events: {
                    On: vi.fn()
                }
            }
        };
        client = new ArduinoClient();
        runtime = new ArduinoRuntime();
    });

    describe('Initialization & Status', () => {
        it('initializes and checks readiness', async () => {
            await runtime.init({ serialPort: '/dev/ttyACM0', baudRate: 115200 });
            expect(ArduinoService.Init).toHaveBeenCalled();

            const isReady = await runtime.isReady();
            expect(isReady).toBe(true);
            expect(ArduinoService.IsReady).toHaveBeenCalled();

            const version = await runtime.getVersion();
            expect(version).toBe('1.5.0');
            expect(ArduinoService.GetVersion).toHaveBeenCalled();
        });
    });

    describe('Compilation & Upload Operations', () => {
        it('compiles code via runtime', async () => {
            const board = { fqbn: 'arduino:avr:uno' } as any;
            const res = await runtime.compileCode('void setup() {}', board);

            expect(res).toBe('/tmp/sketch.hex');
            expect(ArduinoService.CompileCode).toHaveBeenCalledWith('void setup() {}', board);
        });

        it('uploads code via runtime in Wails mode', async () => {
            const board = { fqbn: 'arduino:avr:uno', address: '/dev/ttyACM0' } as any;
            await runtime.uploadCode('/tmp/sketch.hex', board);

            expect(ArduinoService.UploadCode).toHaveBeenCalledWith('/tmp/sketch.hex', board, '/dev/ttyACM0');
        });
    });

    describe('Serial Monitor Operations', () => {
        it('registers serial data listener and opens serial', async () => {
            const callback = vi.fn();
            runtime.onSerialDataRecieved(callback);

            await runtime.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 9600 });
            expect(ArduinoService.OpenSerial).toHaveBeenCalledWith('/dev/ttyACM0', 9600);

            await runtime.sendSerial('HELLO\n');
            expect(ArduinoService.SendSerial).toHaveBeenCalledWith('HELLO\n');

            const isOpen = await runtime.isSerialOpen();
            expect(isOpen).toBe(true);

            await runtime.updateBaudRate(115200);
            expect(ArduinoService.UpdateBaudRate).toHaveBeenCalledWith(115200);

            await runtime.closeSerial();
            expect(ArduinoService.CloseSerial).toHaveBeenCalled();
        });
    });

    describe('Platforms & Libraries Operations', () => {
        it('executes platform management methods', async () => {
            await runtime.listPlatforms();
            expect(ArduinoService.ListPlatforms).toHaveBeenCalled();

            await runtime.installPlatform('arduino:avr');
            expect(ArduinoService.InstallPlatform).toHaveBeenCalledWith('arduino:avr');

            await runtime.uninstallPlatform('arduino:avr');
            expect(ArduinoService.UninstallPlatform).toHaveBeenCalledWith('arduino:avr');

            await runtime.arePlatformsUpgradable();
            expect(ArduinoService.ArePlatformsUpgradable).toHaveBeenCalled();

            await runtime.upgradeAllPlatforms();
            expect(ArduinoService.UpgradeAllPlatforms).toHaveBeenCalled();
        });

        it('executes library management methods', async () => {
            await runtime.listLibraries();
            expect(ArduinoService.ListLibraries).toHaveBeenCalled();

            await runtime.installLibrary('Servo', '1.2.0');
            expect(ArduinoService.InstallLibrary).toHaveBeenCalledWith('Servo', '1.2.0');

            await runtime.uninstallLibrary('Servo');
            expect(ArduinoService.UninstallLibrary).toHaveBeenCalledWith('Servo');

            await runtime.areLibrariesUpgradable();
            expect(ArduinoService.AreLibrariesUpgradable).toHaveBeenCalled();

            await runtime.upgradeAllLibraries();
            expect(ArduinoService.UpgradeAllLibraries).toHaveBeenCalled();
        });

        it('executes board and device discovery', async () => {
            const boards = await runtime.listBoards();
            expect(boards).toHaveLength(1);
            expect(ArduinoService.ListBoards).toHaveBeenCalled();

            const devices = await runtime.listInstalledDevices();
            expect(devices).toHaveLength(1);
            expect(ArduinoService.ListInstalledDevices).toHaveBeenCalled();
        });
    });
});
