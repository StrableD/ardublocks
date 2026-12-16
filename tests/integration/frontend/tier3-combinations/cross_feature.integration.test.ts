import type * as Blockly from 'blockly';
import { beforeEach, describe, expect, it } from 'vitest';
import { createTestEnvironment, type TestEnvironment } from '../../../harness';
import { LoggingClient } from '../../../packages/logging/src/frontend/LoggingClient';
import { ArduinoController } from '../../../packages/ui/src/lib/controller/ArduinoController';
import { EventBus } from '../../../packages/ui/src/lib/controller/EventBus';
import { ExtensionController } from '../../../packages/ui/src/lib/controller/ExtensionController';
import { WorkspaceController } from '../../../packages/ui/src/lib/controller/WorkspaceController';

describe('Tier 3: Cross-Feature Combinations & State Interactions E2E', () => {
    let env: TestEnvironment;

    beforeEach(() => {
        env = createTestEnvironment();
    });

    it('TC3.1: should activate IO extension, generate C++ code with digital write block, and compile successfully', async () => {
        const extRuntime = await env.createExtensionRuntime();
        const arduino = await env.createArduinoRuntime();
        const workspace = env.workspace.getWorkspace() as unknown as Blockly.WorkspaceSvg;

        await extRuntime.loadExtension('io');
        await extRuntime.activateExtension('io', workspace);

        // Create a digital_write block on workspace
        env.workspace.newBlock('digital_write');

        const generatedCode = extRuntime.generateCode(workspace);
        expect(generatedCode).toContain('digitalWrite(13, HIGH);');

        const fullSketch = `
void setup() {
  ${generatedCode}
}
void loop() {}
`;
        const buildPath = await arduino.compileCode(fullSketch, { fqbn: 'arduino:avr:uno' });
        expect(buildPath).toBeDefined();
        expect(env.arduinoCLI.getCompileCount()).toBe(1);
    });

    it('TC3.2: should activate Servo extension, install dependency library, compile servo sketch, and upload to device', async () => {
        const extRuntime = await env.createExtensionRuntime();
        const arduino = await env.createArduinoRuntime();
        const workspace = env.workspace.getWorkspace() as unknown as Blockly.WorkspaceSvg;

        // 1. Activate servo extension & install Servo library
        await extRuntime.loadExtension('servo');
        const requiredLibs = extRuntime.getLibraries('servo');
        for (const lib of requiredLibs) {
            await arduino.installLibrary(lib.name, lib.version);
        }
        await extRuntime.activateExtension('servo', workspace);

        // 2. Generate code with servo block
        env.workspace.newBlock('servo_attach');
        const servoCode = extRuntime.generateCode(workspace);

        const sketch = `
${servoCode}
void setup() {}
void loop() {}
`;
        // 3. Compile code
        const buildPath = await arduino.compileCode(sketch, { fqbn: 'arduino:avr:nano', name: 'Arduino Nano' });
        expect(buildPath).toBeDefined();

        // 4. Upload binary
        await arduino.uploadCode(buildPath, { fqbn: 'arduino:avr:nano', address: '/dev/ttyACM0' });
        expect(env.arduinoCLI.getUploadCount()).toBe(1);
    });

    it('TC3.3: should select Arduino Uno from device catalog, compile for Uno FQBN, and upload to Uno port', async () => {
        const deviceRuntime = await env.createDeviceRuntime();
        const arduino = await env.createArduinoRuntime();

        // 1. Select device
        const uno = await deviceRuntime.getDeviceByFqbn('arduino:avr:uno');
        expect(uno).toBeDefined();

        // 2. Discover connected board
        const connected = await arduino.listBoards();
        const unoPort = connected.find(b => b.matching.some((m: { fqbn?: string }) => m.fqbn === uno?.getFQBN()));
        expect(unoPort).toBeDefined();

        if (!uno || !unoPort) {
            throw new Error('Expected uno and unoPort to be defined');
        }

        // 3. Compile and upload
        const sketch = 'void setup() { pinMode(13, OUTPUT); } void loop() { digitalWrite(13, HIGH); }';
        const buildPath = await arduino.compileCode(sketch, { fqbn: uno.getFQBN(), name: uno.getName() });
        await arduino.uploadCode(buildPath, { fqbn: uno.getFQBN(), address: unoPort.port });

        expect(env.arduinoCLI.getUploadCount()).toBe(1);
    });

    it('TC3.4: should handle device switch mid-session from Arduino Uno to ESP32 Dev Module and recompile', async () => {
        const deviceRuntime = await env.createDeviceRuntime();
        const arduino = await env.createArduinoRuntime();

        // Start on Uno
        const uno = await deviceRuntime.getDeviceByFqbn('arduino:avr:uno');
        expect(uno).toBeDefined();
        if (!uno) {
            throw new Error('Expected uno to be defined');
        }
        const unoBuild = await arduino.compileCode('void setup() {} void loop() {}', { fqbn: uno.getFQBN() });
        expect(unoBuild).toBeDefined();

        // Switch to ESP32
        const esp32 = await deviceRuntime.getDeviceByFqbn('esp32:esp32:esp32');
        expect(esp32).toBeDefined();
        if (!esp32) {
            throw new Error('Expected esp32 to be defined');
        }

        const esp32Sketch = `
#include <WiFi.h>
void setup() { Serial.begin(115200); }
void loop() {}
`;
        const esp32Build = await arduino.compileCode(esp32Sketch, { fqbn: esp32.getFQBN() });
        expect(esp32Build).toBeDefined();

        await arduino.uploadCode(esp32Build, { fqbn: esp32.getFQBN(), address: 'COM3' });
        expect(env.arduinoCLI.getUploadCount()).toBe(1);
    });

    it('TC3.5: should coordinate serial monitor closure prior to uploading to avoid port contention and reopen afterwards', async () => {
        const arduino = await env.createArduinoRuntime();
        const port = '/dev/ttyACM0';
        const baud = 115200;

        // 1. Serial monitor is open
        await arduino.openSerial({ serialPort: port, baudRate: baud });
        expect(await arduino.isSerialOpen()).toBe(true);

        // 2. Prepare upload: close serial first
        await arduino.closeSerial();
        expect(await arduino.isSerialOpen()).toBe(false);

        // 3. Flash binary
        const buildPath = '/tmp/ardublocks-sketch-reopen';
        await arduino.uploadCode(buildPath, { fqbn: 'arduino:avr:uno', address: port });
        expect(env.arduinoCLI.getUploadCount()).toBe(1);

        // 4. Reopen serial monitor
        await arduino.openSerial({ serialPort: port, baudRate: baud });
        expect(await arduino.isSerialOpen()).toBe(true);

        await arduino.closeSerial();
    });

    it('TC3.6: should change baud rate on live serial stream, send command, and receive response', async () => {
        const arduino = await env.createArduinoRuntime();
        const responses: string[] = [];

        arduino.onSerialDataRecieved(data => {
            responses.push(data);
        });

        // 1. Open at 9600
        await arduino.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 9600 });

        // 2. Update to 115200
        await arduino.updateBaudRate(115200);
        expect(env.arduinoCLI.getActiveSerialBaudRate()).toBe(115200);

        // 3. Send PING command and await PONG response
        await arduino.sendSerial('PING\n');
        expect(responses).toContain('PONG\n');

        await arduino.closeSerial();
    });

    it('TC3.7: should activate multiple extensions simultaneously (IO + Time) and generate combined code', async () => {
        const extRuntime = await env.createExtensionRuntime();
        const arduino = await env.createArduinoRuntime();
        const workspace = env.workspace.getWorkspace() as unknown as Blockly.WorkspaceSvg;

        await extRuntime.loadExtension('io');
        await extRuntime.activateExtension('io', workspace);

        await extRuntime.loadExtension('time');
        await extRuntime.activateExtension('time', workspace);

        expect(extRuntime.isExtensionActive('io')).toBe(true);
        expect(extRuntime.isExtensionActive('time')).toBe(true);

        env.workspace.newBlock('digital_write');
        env.workspace.newBlock('time_delay');

        const combinedCode = extRuntime.generateCode(workspace);
        expect(combinedCode).toContain('digitalWrite(13, HIGH);');
        expect(combinedCode).toContain('delay(1000);');

        const sketch = `
void setup() {
  ${combinedCode}
}
void loop() {}
`;
        const buildPath = await arduino.compileCode(sketch, { fqbn: 'arduino:avr:uno' });
        expect(buildPath).toBeDefined();
    });

    it('TC3.8: should deactivate extension and ensure generator handles subsequent code generation without active extension handlers', async () => {
        const extRuntime = await env.createExtensionRuntime();
        const workspace = env.workspace.getWorkspace() as unknown as Blockly.WorkspaceSvg;

        await extRuntime.loadExtension('time');
        await extRuntime.activateExtension('time', workspace);
        expect(extRuntime.isExtensionActive('time')).toBe(true);

        await extRuntime.deactivateExtension('time', workspace);
        expect(extRuntime.isExtensionActive('time')).toBe(false);

        const codeAfterDeactivate = extRuntime.generateCode(workspace);
        expect(codeAfterDeactivate).toBeDefined();
    });

    it('TC3.9: should record structured logging entries across compile error and serial recovery pipelines', async () => {
        const logger = new LoggingClient();
        const arduino = await env.createArduinoRuntime();

        await logger.info('Starting build process', { target: 'arduino:avr:uno' });

        try {
            await arduino.compileCode('undeclared_function();', { fqbn: 'arduino:avr:uno' });
        } catch (err: unknown) {
            const errorMsg = err instanceof Error ? err.message : String(err);
            await logger.error('Build failed', { error: errorMsg });
        }

        expect(env.logs).toHaveLength(2);
        expect(env.logs[0].message).toBe('Starting build process');
        expect(env.logs[1].message).toBe('Build failed');
        expect(env.logs[1].meta.error).toContain('undeclared_function');
    });

    it('TC3.10: should support rapid iterative compile cycles with cached build invalidation', async () => {
        const arduino = await env.createArduinoRuntime();
        const sketches = [
            'void setup() { pinMode(1, OUTPUT); } void loop() {}',
            'void setup() { pinMode(2, OUTPUT); } void loop() {}',
            'void setup() { pinMode(3, OUTPUT); } void loop() {}'
        ];

        const buildPaths: string[] = [];
        for (const sketch of sketches) {
            const buildPath = await arduino.compileCode(sketch, { fqbn: 'arduino:avr:uno' });
            buildPaths.push(buildPath);
        }

        expect(buildPaths).toHaveLength(3);
        expect(env.arduinoCLI.getCompileCount()).toBe(3);
    });

    it('TC3.11: should coordinate full BlockGui controller orchestrator and propagate EventBus notifications', async () => {
        const eventBus = new EventBus();
        const arduinoRuntime = await env.createArduinoRuntime();
        await env.createDeviceRuntime();
        const extensionRuntime = await env.createExtensionRuntime();

        const emittedEvents: string[] = [];
        eventBus.on('extensionActivated', id => emittedEvents.push(`activated:${id}`));
        eventBus.on('extensionDeactivated', id => emittedEvents.push(`deactivated:${id}`));
        eventBus.on('serialDataReceived', data => emittedEvents.push(`serial:${data.trim()}`));

        const workspaceCtrl = new WorkspaceController(eventBus);
        const extCtrl = new ExtensionController(extensionRuntime, arduinoRuntime, workspaceCtrl, eventBus);
        const arduinoCtrl = new ArduinoController(arduinoRuntime, eventBus);

        // Load & Activate extension through controller
        await extCtrl.load('io', { activate: true });
        expect(emittedEvents).toContain('activated:io');

        // Test serial event routing through controller
        await arduinoCtrl.openSerial(() => {}, { serialPort: '/dev/ttyACM0', baudRate: 9600 });
        env.arduinoCLI.emitSerialData('ControllerTest\n');
        expect(emittedEvents).toContain('serial:ControllerTest');

        await arduinoCtrl.closeSerial();
    });
});
