import { LogLevel } from '@ardublocks/logging';
import { beforeEach, describe, expect, it } from 'vitest';
import { LoggingClient } from '../../packages/logging/src/frontend/LoggingClient';
import { createTestEnvironment, type TestEnvironment } from '../harness';

describe('Cross-Boundary IPC & Backend Services Integration', () => {
    let env: TestEnvironment;

    beforeEach(() => {
        env = createTestEnvironment();
    });

    describe('ArduinoService IPC Bindings', () => {
        it('should initialize Arduino CLI instance and fetch core version via IPC', async () => {
            const arduino = await env.createArduinoRuntime();
            expect(env.arduinoCLI.isInitialized()).toBe(true);

            const version = await arduino.getVersion();
            expect(version).toBe('0.35.3');

            const calls = env.bridge.getCallsForMethod(1463477591); // GetVersion
            expect(calls).toHaveLength(1);
        });

        it('should list connected boards and match properties', async () => {
            const arduino = await env.createArduinoRuntime();
            const boards = await arduino.listBoards();

            expect(boards).toHaveLength(2);
            expect(boards[0].port).toBe('/dev/ttyACM0');
            expect(boards[0].matching[0].name).toBe('Arduino Uno');
            expect(boards[0].matching[0].fqbn).toBe('arduino:avr:uno');
            expect(boards[1].port).toBe('COM3');
            expect(boards[1].matching[0].name).toBe('ESP32 Dev Module');
        });

        it('should list all installed board definitions', async () => {
            const arduino = await env.createArduinoRuntime();
            const installed = await arduino.listInstalledDevices();

            expect(installed.length).toBeGreaterThanOrEqual(4);
            const fqbns = installed.map(b => b.fqbn);
            expect(fqbns).toContain('arduino:avr:uno');
            expect(fqbns).toContain('arduino:avr:nano');
            expect(fqbns).toContain('esp32:esp32:esp32');
        });

        it('should manage platform toolchains across IPC boundary', async () => {
            const arduino = await env.createArduinoRuntime();

            const platforms = await arduino.listPlatforms();
            const avrPlatform = platforms.find(p => p.id === 'arduino:avr');
            expect(avrPlatform?.installed).toBe(true);

            // Install SAMD platform
            await arduino.installPlatform('arduino:samd');
            const updated = await arduino.listPlatforms();
            const samdPlatform = updated.find(p => p.id === 'arduino:samd');
            expect(samdPlatform?.installed).toBe(true);

            // Uninstall SAMD platform
            await arduino.uninstallPlatform('arduino:samd');
            const postUninstall = await arduino.listPlatforms();
            const uninstalledSamd = postUninstall.find(p => p.id === 'arduino:samd');
            expect(uninstalledSamd?.installed).toBe(false);
        });

        it('should manage Arduino library dependencies via IPC', async () => {
            const arduino = await env.createArduinoRuntime();

            const libraries = await arduino.listLibraries();
            expect(libraries.some(l => l.name === 'Servo')).toBe(true);

            // Install new library
            await arduino.installLibrary('DHT_sensor_library', '1.4.4');
            const updated = await arduino.listLibraries();
            expect(updated.some(l => l.name === 'DHT_sensor_library')).toBe(true);

            // Uninstall library
            await arduino.uninstallLibrary('DHT_sensor_library');
            const postUninstall = await arduino.listLibraries();
            expect(postUninstall.some(l => l.name === 'DHT_sensor_library')).toBe(false);
        });
    });

    describe('DeviceCatalogService IPC Bindings', () => {
        it('should list all catalog devices across IPC boundary', async () => {
            const deviceRuntime = await env.createDeviceRuntime();
            const devices = await deviceRuntime.listDevices();

            expect(devices.length).toBeGreaterThanOrEqual(4);
            const uno = devices.find(d => d.getFQBN() === 'arduino:avr:uno');
            expect(uno).toBeDefined();
            expect(uno?.getName()).toBe('Arduino Uno');
            expect(uno?.getManufacturer()).toBe('Arduino');
            expect(uno?.getFQBN()).toBe('arduino:avr:uno');
        });

        it('should get device by FQBN', async () => {
            const deviceRuntime = await env.createDeviceRuntime();
            const nano = await deviceRuntime.getDeviceByFqbn('arduino:avr:nano');

            expect(nano).toBeDefined();
            expect(nano?.getName()).toBe('Arduino Nano');
            expect(nano?.getPins().length).toBeGreaterThan(0);
        });

        it('should return null for non-existent FQBN', async () => {
            const deviceRuntime = await env.createDeviceRuntime();
            const nonExistent = await deviceRuntime.getDeviceByFqbn('unknown:vendor:board');
            expect(nonExistent).toBeUndefined();
        });
    });

    describe('ExtensionService IPC Bindings', () => {
        it('should list extension catalog entries', async () => {
            const extRuntime = await env.createExtensionRuntime();
            const metadataList = await extRuntime.listExtensionMetadata();

            expect(metadataList.length).toBeGreaterThanOrEqual(6);
            const ids = metadataList.map(m => m.manifest.id);
            expect(ids).toContain('logic');
            expect(ids).toContain('loops');
            expect(ids).toContain('io');
            expect(ids).toContain('servo');
        });

        it('should reload extension catalog via IPC', async () => {
            const extRuntime = await env.createExtensionRuntime();
            await extRuntime.client.reload();

            const reloadCalls = env.bridge.getCallsForMethod(1397107374); // Reload
            expect(reloadCalls).toHaveLength(1);
        });
    });

    describe('LoggingService IPC & Structured Event Routing', () => {
        it('should relay frontend logs to backend via Wails IPC', async () => {
            const logger = new LoggingClient();

            await logger.info('Test information message', { component: 'TestRunner', runId: 101 });
            await logger.warn('Test warning message', { threshold: 85 });
            await logger.error('Test error message', { errorCode: 'ERR_COMPILE' });

            expect(env.logs).toHaveLength(3);
            expect(env.logs[0].level).toBe(LogLevel.INFO);
            expect(env.logs[0].message).toBe('Test information message');
            expect(env.logs[0].meta).toEqual({ component: 'TestRunner', runId: 101 });

            expect(env.logs[1].level).toBe(LogLevel.WARN);
            expect(env.logs[2].level).toBe(LogLevel.ERROR);
        });
    });

    describe('Asynchronous Wails Event Subscriptions', () => {
        it('should deliver backend events to registered listeners', async () => {
            const receivedEvents: string[] = [];
            const win = window as unknown as {
                wails: { Events: { On: (ev: string, cb: (e: { data: string }) => void) => () => void } };
            };
            const unsubscribe = win.wails.Events.On('serial-data', event => {
                receivedEvents.push(event.data);
            });

            env.arduinoCLI.emitSerialData('Sensor reading: 42\n');
            env.arduinoCLI.emitSerialData('Sensor reading: 43\n');

            expect(receivedEvents).toEqual(['Sensor reading: 42\n', 'Sensor reading: 43\n']);

            unsubscribe();
            env.arduinoCLI.emitSerialData('Sensor reading: 44\n');
            // No new events received after unsubscribing
            expect(receivedEvents).toHaveLength(2);
        });
    });
});
