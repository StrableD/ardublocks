import { describe, it, expect, beforeEach } from 'vitest';
import { createTestEnvironment, type TestEnvironment } from '../../../harness';
import { EventBus } from '../../../packages/ui/src/lib/controller/EventBus';
import { ArduinoController } from '../../../packages/ui/src/lib/controller/ArduinoController';
import { ExtensionController } from '../../../packages/ui/src/lib/controller/ExtensionController';
import { WorkspaceController } from '../../../packages/ui/src/lib/controller/WorkspaceController';
import { LoggingClient } from '../../../packages/logging/src/frontend/LoggingClient';

describe('Tier 5: Adversarial Coverage Hardening & Stress Testing', () => {
    let env: TestEnvironment;

    beforeEach(() => {
        env = createTestEnvironment();
    });

    // =========================================================================
    // Category 1: Extreme Inputs & Boundary Overload
    // =========================================================================
    describe('1. Extreme Inputs & Boundary Overload', () => {
        it('TC5.1: should handle 1MB+ megabyte-sized sketch compilation without buffer overflow or OOM', async () => {
            const arduino = await env.createArduinoRuntime();

            // Generate a ~1MB C++ sketch with multiple function and data lines
            const lines: string[] = ['// Mega Sketch Header', 'void setup() { Serial.begin(115200); }', 'void loop() {}'];
            const lineChunk = 'const char block_' + 'X'.repeat(800) + '[] = "data";';
            for (let i = 0; i < 1200; i++) {
                lines.push(`const char data_block_${i}[] = "${'A'.repeat(800)}";`);
            }
            const largeSketch = lines.join('\n');

            expect(largeSketch.length).toBeGreaterThan(1000000);

            const buildPath = await arduino.compileCode(largeSketch, { fqbn: 'arduino:avr:uno', name: 'Arduino Uno' });
            expect(buildPath).toBeDefined();
            expect(buildPath).toContain('/tmp/ardublocks-sketch-');

            await arduino.uploadCode(buildPath, { fqbn: 'arduino:avr:uno', address: '/dev/ttyACM0' });
            expect(env.arduinoCLI.getUploadCount()).toBe(1);
        });

        it('TC5.2: should process massive multi-language Unicode, CJK, RTL Arabic/Hebrew, and surrogate pair payloads across compile, upload and logs', async () => {
            const arduino = await env.createArduinoRuntime();
            const logger = new LoggingClient();

            const unicodePayload = [
                '// 🌍 Multilingual stress payload',
                '// CJK: 測試 漢字 こんにちは 한국어 👾',
                '// RTL: مرحبا بالعالم שלום עולם',
                '// Symbols: ⚡ 🚀 🔥 🤖 ⚙️ 📟 🔬 🛠️',
                '// Math & Accents: ∑(x) = ∫ ∇ • f(x)dx, café, naïve, façade, résumé',
                '// Zero-width & combining: a\u200Bb\u200Cc\u200Dd\u0300\u0301\u0302',
                'void setup() {',
                '  Serial.begin(115200);',
                '  Serial.println("UTF8_START: 🌟 🚀 ⚡ 漢字 مرحبا :UTF8_END");',
                '}',
                'void loop() {}'
            ].join('\n');

            // 1. Log unicode payload
            await logger.info('Compiling multilingual unicode sketch', { payload: unicodePayload });
            expect(env.logs).toHaveLength(1);
            expect(env.logs[0].meta.payload).toContain('漢字');

            // 2. Compile sketch
            const buildPath = await arduino.compileCode(unicodePayload, { fqbn: 'esp32:esp32:esp32', name: 'ESP32 Dev Module' });
            expect(buildPath).toBeDefined();

            // 3. Upload sketch
            await arduino.uploadCode(buildPath, { fqbn: 'esp32:esp32:esp32', address: 'COM3' });
            expect(env.arduinoCLI.getUploadCount()).toBe(1);

            // 4. Stream unicode response through serial monitor
            const rxLogs: string[] = [];
            arduino.onSerialDataRecieved(data => rxLogs.push(data));

            await arduino.openSerial({ serialPort: 'COM3', baudRate: 115200 });
            env.arduinoCLI.emitSerialData('UTF8_START: 🌟 🚀 ⚡ 漢字 مرحبا :UTF8_END\r\n');

            expect(rxLogs).toContain('UTF8_START: 🌟 🚀 ⚡ 漢字 مرحبا :UTF8_END\r\n');
            await arduino.closeSerial();
        });

        it('TC5.3: should stream raw binary sequences, null bytes (\\x00), high ANSI controls and 8-bit bytes without truncation', async () => {
            const arduino = await env.createArduinoRuntime();
            const receivedChunks: string[] = [];

            arduino.onSerialDataRecieved(data => {
                receivedChunks.push(data);
            });

            await arduino.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 115200 });

            // Binary string with null bytes, 0xFF, ANSI control sequences, escape chars
            const binarySequence = '\x00\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0A\x0B\x0C\x0D\x0E\x0F\x1B[2J\x1B[H\x7F\x80\xFE\xFF';
            env.arduinoCLI.emitSerialData(binarySequence);

            expect(receivedChunks).toHaveLength(1);
            expect(receivedChunks[0]).toBe(binarySequence);
            expect(receivedChunks[0].charCodeAt(0)).toBe(0); // Null byte intact
            expect(receivedChunks[0].charCodeAt(receivedChunks[0].length - 1)).toBe(0xFF); // 0xFF intact

            await arduino.closeSerial();
        });

        it('TC5.4: should sustain dynamic baud rate transitions from min (300) to max (921600) during streaming', async () => {
            const arduino = await env.createArduinoRuntime();
            const receivedData: string[] = [];

            arduino.onSerialDataRecieved(data => {
                receivedData.push(data);
            });

            // Start at minimum baud
            await arduino.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 300 });
            expect(env.arduinoCLI.getActiveSerialBaudRate()).toBe(300);

            const testBauds = [1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600];

            for (const baud of testBauds) {
                await arduino.updateBaudRate(baud);
                expect(env.arduinoCLI.getActiveSerialBaudRate()).toBe(baud);
                env.arduinoCLI.emitSerialData(`DATA_AT_${baud}\n`);
            }

            expect(receivedData).toHaveLength(testBauds.length);
            expect(receivedData[0]).toBe('DATA_AT_1200\n');
            expect(receivedData[receivedData.length - 1]).toBe('DATA_AT_921600\n');

            await arduino.closeSerial();
        });
    });

    // =========================================================================
    // Category 2: Rapid State Changes, Concurrency & Churn
    // =========================================================================
    describe('2. Rapid State Changes, Concurrency & Churn', () => {
        it('TC5.5: should execute 50 rapid serial connect/disconnect cycles without race conditions or leaks', async () => {
            const arduino = await env.createArduinoRuntime();
            const port = '/dev/ttyACM0';

            for (let i = 0; i < 50; i++) {
                expect(await arduino.isSerialOpen()).toBe(false);
                await arduino.openSerial({ serialPort: port, baudRate: 115200 });
                expect(await arduino.isSerialOpen()).toBe(true);

                // Send test packet
                await arduino.sendSerial(`LOOP_${i}\n`);

                await arduino.closeSerial();
                expect(await arduino.isSerialOpen()).toBe(false);
            }

            expect(env.arduinoCLI.getTxHistory()).toHaveLength(50);
        });

        it('TC5.6: should handle rapid concurrent compilation requests with distinct target FQBNs', async () => {
            const arduino = await env.createArduinoRuntime();
            const targets = [
                { fqbn: 'arduino:avr:uno', code: 'void setup() { pinMode(1, OUTPUT); } void loop() {}' },
                { fqbn: 'arduino:avr:nano', code: 'void setup() { pinMode(2, OUTPUT); } void loop() {}' },
                { fqbn: 'arduino:avr:mega', code: 'void setup() { pinMode(3, OUTPUT); } void loop() {}' },
                { fqbn: 'esp32:esp32:esp32', code: 'void setup() { Serial.begin(115200); } void loop() {}' }
            ];

            // Execute 20 concurrent compilation jobs
            const compilePromises = Array.from({ length: 20 }, (_, idx) => {
                const target = targets[idx % targets.length];
                return arduino.compileCode(target.code, { fqbn: target.fqbn });
            });

            const results = await Promise.all(compilePromises);

            expect(results).toHaveLength(20);
            for (const res of results) {
                expect(res).toBeDefined();
                expect(res.startsWith('/tmp/ardublocks-sketch-')).toBe(true);
            }
            expect(env.arduinoCLI.getCompileCount()).toBe(20);
        });

        it('TC5.7: should handle rapid extension activation/deactivation churn during continuous code generation', async () => {
            const extRuntime = await env.createExtensionRuntime();
            const workspace = env.workspace.getWorkspace();

            await extRuntime.loadExtension('io');
            await extRuntime.loadExtension('time');
            await extRuntime.loadExtension('servo');

            // Activate extensions so block types are registered in Blockly
            await extRuntime.activateExtension('io', workspace as any);
            await extRuntime.activateExtension('time', workspace as any);
            await extRuntime.activateExtension('servo', workspace as any);

            env.workspace.newBlock('digital_write');
            env.workspace.newBlock('time_delay');
            env.workspace.newBlock('servo_attach');

            for (let round = 0; round < 15; round++) {
                // Activate all
                await extRuntime.activateExtension('io', workspace as any);
                await extRuntime.activateExtension('time', workspace as any);
                await extRuntime.activateExtension('servo', workspace as any);

                expect(extRuntime.isExtensionActive('io')).toBe(true);
                expect(extRuntime.isExtensionActive('time')).toBe(true);
                expect(extRuntime.isExtensionActive('servo')).toBe(true);

                let code = extRuntime.generateCode(workspace as any);
                expect(code).toContain('digitalWrite(13, HIGH);');
                expect(code).toContain('delay(1000);');

                // Deactivate subset
                await extRuntime.deactivateExtension('io', workspace as any);
                await extRuntime.deactivateExtension('servo', workspace as any);

                expect(extRuntime.isExtensionActive('io')).toBe(false);
                expect(extRuntime.isExtensionActive('servo')).toBe(false);
                expect(extRuntime.isExtensionActive('time')).toBe(true);

                code = extRuntime.generateCode(workspace as any);
                expect(code).toBeDefined();

                // Reactivate
                await extRuntime.activateExtension('io', workspace as any);
                expect(extRuntime.isExtensionActive('io')).toBe(true);
            }
        });

        it('TC5.8: should withstand EventBus storm with 20 listeners and 500 high-frequency events', async () => {
            const eventBus = new EventBus();
            let totalReceived = 0;
            const listenerCount = 20;
            const eventCount = 500;

            for (let i = 0; i < listenerCount; i++) {
                eventBus.on('serialDataReceived', () => {
                    totalReceived++;
                });
            }

            for (let e = 0; e < eventCount; e++) {
                eventBus.emit('serialDataReceived', `TELEMETRY_PACKET_${e}`);
            }

            expect(totalReceived).toBe(listenerCount * eventCount);
        });
    });

    // =========================================================================
    // Category 3: Fault Injection & Resilience
    // =========================================================================
    describe('3. Fault Injection & Resilience', () => {
        it('TC5.9: should gracefully handle injected IPC transport failures and recover on subsequent calls', async () => {
            const arduino = await env.createArduinoRuntime();

            // Inject fault into CompileCode IPC method (ID: 2727706013)
            env.bridge.injectError(2727706013, new Error('IPC Bridge Connection Terminated: EPIPE'));

            await expect(
                arduino.compileCode('void setup() {} void loop() {}', { fqbn: 'arduino:avr:uno' })
            ).rejects.toThrow('IPC Bridge Connection Terminated: EPIPE');

            // Clear injected fault -> verify system recovers immediately
            env.bridge.clearInjectedError(2727706013);

            const recoveredBuild = await arduino.compileCode('void setup() {} void loop() {}', { fqbn: 'arduino:avr:uno' });
            expect(recoveredBuild).toBeDefined();
            expect(env.arduinoCLI.getCompileCount()).toBe(1);
        });

        it('TC5.10: should detect and handle hardware port disconnect mid-operation (USB unplug simulation)', async () => {
            const arduino = await env.createArduinoRuntime();
            const port = '/dev/ttyACM0';

            // Port is initially present
            await arduino.openSerial({ serialPort: port, baudRate: 9600 });
            expect(await arduino.isSerialOpen()).toBe(true);

            // Simulate USB unplug: remove port from virtual hardware
            env.arduinoCLI.removePort(port);

            // Close serial connection cleanly
            await arduino.closeSerial();
            expect(await arduino.isSerialOpen()).toBe(false);

            // Attempt to re-open non-existent port should fail with clean error
            await expect(
                arduino.openSerial({ serialPort: port, baudRate: 9600 })
            ).rejects.toThrow(`Cannot open serial port '${port}': Port not found`);

            // Re-plug USB device
            env.arduinoCLI.addPort({
                address: port,
                protocol: 'serial',
                hardwareId: 'USB\\VID_2341&PID_0043',
                connectedBoard: { name: 'Arduino Uno', fqbn: 'arduino:avr:uno' }
            });

            // Connection succeeds again
            await arduino.openSerial({ serialPort: port, baudRate: 9600 });
            expect(await arduino.isSerialOpen()).toBe(true);
            await arduino.closeSerial();
        });

        it('TC5.11: should handle corrupted extension manifests and missing 404 bundles without crashing', async () => {
            const extRuntime = await env.createExtensionRuntime();

            // Attempt to load unknown non-existent extension ID
            await expect(extRuntime.loadExtension('corrupted_or_missing_extension')).rejects.toThrow(
                "Extension with id 'corrupted_or_missing_extension' not found."
            );

            // Verify healthy extensions remain operational
            await extRuntime.loadExtension('io');
            expect(extRuntime.isExtensionActive('io')).toBe(false);
            await extRuntime.activateExtension('io', env.workspace.getWorkspace() as any);
            expect(extRuntime.isExtensionActive('io')).toBe(true);
        });

        it('TC5.12: should sanitize adversarial queries against Device Catalog (SQL injection & directory traversal)', async () => {
            const deviceRuntime = await env.createDeviceRuntime();

            const maliciousFqbns = [
                "../../../../etc/passwd",
                "' OR '1'='1",
                "arduino:avr:uno; DROP TABLE devices;--",
                "<script>alert('xss')</script>",
                "arduino\x00avr:uno",
                "COM1\0/dev/null",
                "   ",
                "\t\n\r"
            ];

            for (const badFqbn of maliciousFqbns) {
                const res = await deviceRuntime.getDeviceByFqbn(badFqbn);
                expect(res).toBeUndefined();
            }

            // Verify standard catalog query works perfectly
            const valid = await deviceRuntime.getDeviceByFqbn('arduino:avr:uno');
            expect(valid).toBeDefined();
            expect(valid?.getName()).toBe('Arduino Uno');
        });

        it('TC5.13: should handle simulated Arduino CLI upload bootloader timeout with diagnostic feedback', async () => {
            const arduino = await env.createArduinoRuntime();
            const port = '/dev/ttyACM0';

            // Arm bootloader timeout trigger on /dev/ttyACM0
            env.arduinoCLI.uploadTimeoutTrigger = port;

            const buildPath = await arduino.compileCode('void setup() {} void loop() {}', { fqbn: 'arduino:avr:uno' });

            await expect(
                arduino.uploadCode(buildPath, { fqbn: 'arduino:avr:uno', address: port })
            ).rejects.toThrow('avrdude: stk500_recv(): programmer is not responding');

            // Disarm trigger -> retry upload -> succeeds
            env.arduinoCLI.uploadTimeoutTrigger = null;
            await arduino.uploadCode(buildPath, { fqbn: 'arduino:avr:uno', address: port });
            expect(env.arduinoCLI.getUploadCount()).toBe(1);
        });
    });

    // =========================================================================
    // Category 4: Resource & Leak Resilience
    // =========================================================================
    describe('4. Resource & Leak Resilience', () => {
        it('TC5.14: should survive workspace block thrashing (adding/removing 100 blocks repeatedly)', async () => {
            const extRuntime = await env.createExtensionRuntime();
            const workspace = env.workspace.getWorkspace();

            await extRuntime.loadExtension('io');
            await extRuntime.activateExtension('io', workspace as any);

            for (let cycle = 0; cycle < 5; cycle++) {
                // Add 10 blocks
                for (let b = 0; b < 10; b++) {
                    env.workspace.newBlock('digital_write');
                }
                const code = extRuntime.generateCode(workspace as any);
                expect(code).toContain('digitalWrite(13, HIGH);');

                // Clear workspace
                env.workspace.clear();
            }
        });

        it('TC5.15: Multi-Tier E2E Adversarial Workflow: Full resilience loop under injected latency & transient errors', async () => {
            const deviceRuntime = await env.createDeviceRuntime();
            const arduino = await env.createArduinoRuntime();
            const extRuntime = await env.createExtensionRuntime();
            const logger = new LoggingClient();
            const workspace = env.workspace.getWorkspace();

            // Set simulated IPC latency
            env.bridge.setLatency(5);

            // Step 1: Select Uno
            const uno = await deviceRuntime.getDeviceByFqbn('arduino:avr:uno');
            expect(uno).toBeDefined();

            // Step 2: Load & activate IO extension
            await extRuntime.loadExtension('io');
            await extRuntime.activateExtension('io', workspace as any);

            // Step 3: Inject transient compile error
            env.arduinoCLI.compileSyntaxErrorTrigger = 'FAULT_INJECTION_TRIGGER';
            const badSketch = 'void setup() { FAULT_INJECTION_TRIGGER; } void loop() {}';

            await expect(arduino.compileCode(badSketch, { fqbn: uno!.getFQBN() })).rejects.toThrow('syntax error near');
            await logger.warn('Compilation failed due to syntax trigger, initiating auto-recovery');

            // Step 4: Correct sketch & recompile
            env.arduinoCLI.compileSyntaxErrorTrigger = null;
            const validSketch = 'void setup() { pinMode(13, OUTPUT); } void loop() { digitalWrite(13, HIGH); }';
            const buildPath = await arduino.compileCode(validSketch, { fqbn: uno!.getFQBN() });
            expect(buildPath).toBeDefined();

            // Step 5: Upload binary
            await arduino.uploadCode(buildPath, { fqbn: uno!.getFQBN(), address: '/dev/ttyACM0' });
            expect(env.arduinoCLI.getUploadCount()).toBe(1);

            // Step 6: Verify serial telemetry
            const serialLogs: string[] = [];
            arduino.onSerialDataRecieved(data => serialLogs.push(data));

            await arduino.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 115200 });
            env.arduinoCLI.emitSerialData('ONLINE: READY\r\n');
            expect(serialLogs).toContain('ONLINE: READY\r\n');

            await arduino.closeSerial();
            expect(await arduino.isSerialOpen()).toBe(false);

            // Step 7: Clear latency
            env.bridge.setLatency(0);
        });
    });
});
