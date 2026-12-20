import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as ArduinoService from '../../src/bindings/ardublocks/packages/arduino-cli/backend/arduinoservice.js';
import { ArduinoClient } from '../../src/frontend/ArduinoClient';
import type { Board, Port } from '../../src/types';

vi.mock('../../src/bindings/ardublocks/packages/arduino-cli/backend/arduinoservice.js', () => ({
    Init: vi.fn().mockResolvedValue(undefined),
    GetVersion: vi.fn().mockResolvedValue('1.0.0'),
    ListBoards: vi.fn().mockResolvedValue([{ name: 'Arduino Uno', fqbn: 'arduino:avr:uno' }]),
    ListInstalledDevices: vi.fn().mockResolvedValue([{ name: 'Arduino Uno' }]),
    InstallPlatform: vi.fn().mockResolvedValue(undefined),
    ListPlatforms: vi.fn().mockResolvedValue([{ id: 'arduino:avr', installed: true }]),
    UpgradeAllPlatforms: vi.fn().mockResolvedValue(undefined),
    ArePlatformsUpgradable: vi.fn().mockResolvedValue(false),
    UninstallPlatform: vi.fn().mockResolvedValue(undefined),
    ListLibraries: vi.fn().mockResolvedValue([{ name: 'Servo', version: '1.0.0' }]),
    InstallLibrary: vi.fn().mockResolvedValue(undefined),
    UninstallLibrary: vi.fn().mockResolvedValue(undefined),
    AreLibrariesUpgradable: vi.fn().mockResolvedValue(false),
    UpgradeAllLibraries: vi.fn().mockResolvedValue(undefined),
    CompileCode: vi.fn().mockResolvedValue('/tmp/sketch.hex'),
    UploadCode: vi.fn().mockResolvedValue(undefined),
    OpenSerial: vi.fn().mockResolvedValue(undefined),
    CloseSerial: vi.fn().mockResolvedValue(undefined),
    SendSerial: vi.fn().mockResolvedValue(undefined),
    IsSerialOpen: vi.fn().mockResolvedValue(true),
    UpdateBaudRate: vi.fn().mockResolvedValue(undefined)
}));

describe('ArduinoClient Unit Tests', () => {
    let client: ArduinoClient;

    beforeEach(() => {
        vi.clearAllMocks();
        // Reset window mocks
        delete (globalThis as unknown as { window?: { wails?: unknown; Electron?: unknown; chrome?: unknown } }).window;
    });

    describe('Constructor runtime detection', () => {
        it('detects desktop electron when window.wails is defined', () => {
            (globalThis as unknown as { window: { wails: unknown } }).window = { wails: {} };
            const c = new ArduinoClient();
            expect(c).toBeDefined();
        });

        it('detects desktop electron when window.Electron is defined', () => {
            (globalThis as unknown as { window: { Electron: unknown } }).window = { Electron: {} };
            const c = new ArduinoClient();
            expect(c).toBeDefined();
        });

        it('respects explicitly provided options runtime', () => {
            const c = new ArduinoClient(undefined, { runtime: 'electron' });
            expect(c).toBeDefined();
        });
    });

    describe('Service delegation methods', () => {
        beforeEach(() => {
            client = new ArduinoClient();
        });

        it('checks readiness and version', async () => {
            expect(await client.isReady()).toBe(true);
            expect(await client.getVersion()).toBe('1.0.0');
            expect(ArduinoService.GetVersion).toHaveBeenCalled();
        });

        it('manages boards and installed devices', async () => {
            const boards = await client.listBoards();
            expect(boards).toEqual([{ name: 'Arduino Uno', fqbn: 'arduino:avr:uno' }]);
            const devices = await client.listInstalledDevices();
            expect(devices).toEqual([{ name: 'Arduino Uno' }]);
        });

        it('manages platforms', async () => {
            await client.installPlatform('arduino:avr');
            expect(ArduinoService.InstallPlatform).toHaveBeenCalledWith('arduino:avr');

            const platforms = await client.listPlatforms();
            expect(platforms).toEqual([{ id: 'arduino:avr', installed: true }]);

            await client.upgradeAllPlatforms();
            expect(ArduinoService.UpgradeAllPlatforms).toHaveBeenCalled();

            expect(await client.arePlatformsUpgradable()).toBe(false);

            await client.uninstallPlatform('arduino:avr');
            expect(ArduinoService.UninstallPlatform).toHaveBeenCalledWith('arduino:avr');
        });

        it('manages libraries', async () => {
            const libs = await client.listLibraries();
            expect(libs).toEqual([{ name: 'Servo', version: '1.0.0' }]);

            await client.installLibrary('Servo', '1.0.0');
            expect(ArduinoService.InstallLibrary).toHaveBeenCalledWith('Servo', '1.0.0');

            await client.installLibrary('Wire');
            expect(ArduinoService.InstallLibrary).toHaveBeenCalledWith('Wire', '');

            await client.uninstallLibrary('Servo');
            expect(ArduinoService.UninstallLibrary).toHaveBeenCalledWith('Servo');

            expect(await client.areLibrariesUpgradable()).toBe(false);

            await client.upgradeAllLibraries();
            expect(ArduinoService.UpgradeAllLibraries).toHaveBeenCalled();
        });

        it('compiles code', async () => {
            const board = { name: 'Uno', fqbn: 'arduino:avr:uno' } as Board;
            const res = await client.compileCode('void setup() {}', board);
            expect(res).toBe('/tmp/sketch.hex');
            expect(ArduinoService.CompileCode).toHaveBeenCalledWith('void setup() {}', board);
        });
    });

    describe('Desktop / Wails serial & upload execution (webClient undefined)', () => {
        let wailsEventCallback: ((event: { data: string }) => void) | undefined;

        beforeEach(() => {
            (globalThis as unknown as { window: { wails: { Events: { On: ReturnType<typeof vi.fn> } } } }).window = {
                wails: {
                    Events: {
                        On: vi.fn().mockImplementation((event: string, cb: (event: { data: string }) => void) => {
                            if (event === 'serial-data') {
                                wailsEventCallback = cb;
                            }
                        })
                    }
                }
            };
            client = new ArduinoClient();
        });

        it('uploads code using port address or fallback port', async () => {
            const board1 = { name: 'Uno', fqbn: 'arduino:avr:uno', address: '/dev/ttyACM0' } as Board & Port;
            await client.uploadCode('/sketch.bin', board1);
            expect(ArduinoService.UploadCode).toHaveBeenCalledWith('/sketch.bin', board1, '/dev/ttyACM0');

            const board2 = { name: 'Uno', fqbn: 'arduino:avr:uno', port: '/dev/ttyUSB0' } as unknown as Board & Port;
            await client.uploadCode('/sketch.bin', board2);
            expect(ArduinoService.UploadCode).toHaveBeenCalledWith('/sketch.bin', board2, '/dev/ttyUSB0');

            const board3 = { name: 'Uno', fqbn: 'arduino:avr:uno' } as Board & Port;
            await client.uploadCode('/sketch.bin', board3);
            expect(ArduinoService.UploadCode).toHaveBeenCalledWith('/sketch.bin', board3, '');
        });

        it('opens serial, registers event handlers, and dispatches incoming events', async () => {
            const received: string[] = [];
            client.onSerialDataRecieved(data => received.push(data));

            await client.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 115200 });
            expect(ArduinoService.OpenSerial).toHaveBeenCalledWith('/dev/ttyACM0', 115200);

            expect(wailsEventCallback).toBeDefined();
            wailsEventCallback?.({ data: 'PING\n' });
            expect(received).toEqual(['PING\n']);
        });

        it('opens serial with default parameters when none provided', async () => {
            await client.openSerial();
            expect(ArduinoService.OpenSerial).toHaveBeenCalledWith('', 9600);
        });

        it('closes serial, sends data, checks status, and updates baud rate', async () => {
            await client.closeSerial();
            expect(ArduinoService.CloseSerial).toHaveBeenCalled();

            await client.sendSerial('CMD');
            expect(ArduinoService.SendSerial).toHaveBeenCalledWith('CMD');

            expect(await client.isSerialOpen()).toBe(true);
            expect(ArduinoService.IsSerialOpen).toHaveBeenCalled();

            await client.updateBaudRate(57600);
            expect(ArduinoService.UpdateBaudRate).toHaveBeenCalledWith(57600);
        });
    });

    describe('Web Serial execution branch (webClient instantiated)', () => {
        let mockSerial: {
            requestPort: ReturnType<typeof vi.fn>;
            getPorts: ReturnType<typeof vi.fn>;
        };

        beforeEach(async () => {
            mockSerial = {
                requestPort: vi.fn().mockResolvedValue({}),
                getPorts: vi.fn().mockResolvedValue([])
            };

            Object.defineProperty(globalThis.navigator, 'serial', {
                value: mockSerial,
                configurable: true,
                writable: true
            });

            client = new ArduinoClient();
            await client.init({ baudRate: 115200 });
        });

        it('delegates uploadCode to webClient', async () => {
            const board = { name: 'Uno', fqbn: 'arduino:avr:uno' } as Board & Port;
            await expect(client.uploadCode('/sketch.bin', board)).rejects.toThrow('Upload functionality is not implemented yet.');
        });

        it('throws when openSerial cannot find port by vendorId', async () => {
            mockSerial.getPorts.mockResolvedValueOnce([]);
            await expect(client.openSerial({ serialPort: '0x2341' })).rejects.toThrow(
                'Serial port not found. Please make sure the device is connected and the correct serial port is specified.'
            );
        });

        it('opens serial and connects callback to serialDataCallbacks', async () => {
            const mockPort = {
                getInfo: () => ({ usbVendorId: '0x2341' }),
                open: vi.fn().mockResolvedValue(undefined),
                close: vi.fn().mockImplementation(async () => {
                    mockPort.readable = null;
                    mockPort.writable = null;
                }),
                readable: {
                    pipeTo: vi.fn()
                } as unknown as ReadableStream | null,
                writable: {} as unknown as WritableStream | null
            };
            mockSerial.getPorts.mockResolvedValueOnce([mockPort]);

            const received: string[] = [];
            client.onSerialDataRecieved(data => received.push(data));

            await client.openSerial({ serialPort: '0x2341', baudRate: 9600 });

            // Now test webClient delegation methods
            expect(await client.isSerialOpen()).toBe(true);

            await client.sendSerial('WEB_TEST');

            await client.updateBaudRate(57600);

            await client.closeSerial();
            expect(await client.isSerialOpen()).toBe(false);
        });
    });

    describe('isSerialSupported', () => {
        it('returns true on desktop environments (wails or webview)', async () => {
            (globalThis as unknown as { window: { wails: unknown } }).window = { wails: {} };
            const c1 = new ArduinoClient();
            expect(await c1.isSerialSupported()).toBe(true);

            (globalThis as unknown as { window: { chrome: { webview: unknown } } }).window = { chrome: { webview: {} } };
            const c2 = new ArduinoClient();
            expect(await c2.isSerialSupported()).toBe(true);
        });

        it('checks navigator.serial on web environments without requiring navigator.usb', async () => {
            delete (globalThis as unknown as { window?: unknown }).window;

            Object.defineProperty(globalThis.navigator, 'serial', { value: {}, configurable: true });
            Object.defineProperty(globalThis.navigator, 'usb', { value: undefined, configurable: true });
            const cWeb = new ArduinoClient();
            expect(await cWeb.isSerialSupported()).toBe(true);

            Object.defineProperty(globalThis.navigator, 'serial', { value: undefined, configurable: true });
            expect(await cWeb.isSerialSupported()).toBe(false);
        });
    });
});
