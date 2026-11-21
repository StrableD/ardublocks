import type * as Blockly from 'blockly';
import { beforeEach, describe, expect, it } from 'vitest';
import { createTestEnvironment, type TestEnvironment } from '../../../harness';

describe('Tier 4: Real-World Application Scenarios E2E', () => {
    let env: TestEnvironment;

    beforeEach(() => {
        env = createTestEnvironment();
    });

    it('TC4.1: Scenario 1 — Complete Beginner Project: Blink LED (Select Board -> Assemble Blocks -> Compile -> Flash -> Monitor)', async () => {
        const deviceRuntime = await env.createDeviceRuntime();
        const arduino = await env.createArduinoRuntime();
        const extRuntime = await env.createExtensionRuntime();
        const workspace = env.workspace.getWorkspace() as unknown as Blockly.WorkspaceSvg;

        // 1. User selects Arduino Uno from catalog
        const uno = await deviceRuntime.getDeviceByFqbn('arduino:avr:uno');
        expect(uno).toBeDefined();
        if (!uno) {
            throw new Error('Uno not found');
        }

        // 2. Discover connected board port
        const connectedBoards = await arduino.listBoards();
        const targetBoard = connectedBoards.find(b => b.matching.some((m: { fqbn?: string }) => m.fqbn === uno.getFQBN()));
        expect(targetBoard).toBeDefined();
        if (!targetBoard) {
            throw new Error('Target board not found');
        }
        const targetPort = targetBoard.port;

        // 3. User loads & activates IO extension
        await extRuntime.loadExtension('io');
        await extRuntime.activateExtension('io', workspace);

        // 4. Assemble Blink LED block logic
        env.workspace.newBlock('digital_write');
        const generatedCode = extRuntime.generateCode(workspace);

        const sketch = `
void setup() {
  pinMode(13, OUTPUT);
  Serial.begin(9600);
  Serial.println("Blink Started");
}

void loop() {
  ${generatedCode}
  delay(1000);
}
`;
        // 5. Trigger compilation
        const buildPath = await arduino.compileCode(sketch, { fqbn: uno.getFQBN(), name: uno.getName() });
        expect(buildPath).toBeDefined();

        // 6. Flash to hardware
        await arduino.uploadCode(buildPath, { fqbn: uno.getFQBN(), address: targetPort });
        expect(env.arduinoCLI.getUploadCount()).toBe(1);

        // 7. Open serial monitor and verify device boot message
        const serialLog: string[] = [];
        arduino.onSerialDataRecieved(data => serialLog.push(data));

        await arduino.openSerial({ serialPort: targetPort, baudRate: 9600 });
        env.arduinoCLI.emitSerialData('Blink Started\r\n');

        expect(serialLog).toContain('Blink Started\r\n');
        await arduino.closeSerial();
    });

    it('TC4.2: Scenario 2 — Extension-Driven Workflow: Custom Servo Extension (Install Lib -> Assemble Servo -> Compile -> Flash)', async () => {
        const deviceRuntime = await env.createDeviceRuntime();
        const arduino = await env.createArduinoRuntime();
        const extRuntime = await env.createExtensionRuntime();
        const workspace = env.workspace.getWorkspace() as unknown as Blockly.WorkspaceSvg;

        // 1. Select Nano board
        const nano = await deviceRuntime.getDeviceByFqbn('arduino:avr:nano');
        expect(nano).toBeDefined();
        if (!nano) {
            throw new Error('Nano not found');
        }

        // 2. Load servo extension & auto-install dependency library
        await extRuntime.loadExtension('servo');
        const requiredLibs = extRuntime.getLibraries('servo');
        for (const lib of requiredLibs) {
            await arduino.installLibrary(lib.name, lib.version);
        }
        await extRuntime.activateExtension('servo', workspace);

        // 3. Assemble servo sweep block
        env.workspace.newBlock('servo_attach');
        env.workspace.newBlock('servo_write');
        const servoBlockCode = extRuntime.generateCode(workspace);

        const sketch = `
${servoBlockCode}

void setup() {}
void loop() {
  delay(500);
}
`;
        // 4. Compile sketch containing Servo library header
        const buildPath = await arduino.compileCode(sketch, { fqbn: nano.getFQBN(), name: nano.getName() });
        expect(buildPath).toBeDefined();

        // 5. Flash to hardware port
        await arduino.uploadCode(buildPath, { fqbn: nano.getFQBN(), address: '/dev/ttyACM0' });
        expect(env.arduinoCLI.getUploadCount()).toBe(1);
    });

    it('TC4.3: Scenario 3 — Interactive Serial Sensor Stream Loop (Connect 115200 -> Command -> Ingest Telemetry -> Close)', async () => {
        const arduino = await env.createArduinoRuntime();
        const telemetryLog: string[] = [];

        arduino.onSerialDataRecieved(data => {
            telemetryLog.push(data);
        });

        // 1. Open serial connection at high-speed baud rate 115200
        await arduino.openSerial({ serialPort: 'COM3', baudRate: 115200 });
        expect(await arduino.isSerialOpen()).toBe(true);

        // 2. Send command to trigger telemetry streaming
        await arduino.sendSerial('START_STREAM\n');

        // 3. Verify incoming sensor telemetry packets
        expect(telemetryLog).toContain('STREAM_STARTED\n');
        expect(telemetryLog).toContain('A0: 512\n');
        expect(telemetryLog).toContain('A0: 520\n');

        // 4. Clean disconnection
        await arduino.closeSerial();
        expect(await arduino.isSerialOpen()).toBe(false);
    });

    it('TC4.4: Scenario 4 — Hotplug & Device Migration: Uno to ESP32 (Board Switch -> Platform Validation -> Recompile -> Flash)', async () => {
        const deviceRuntime = await env.createDeviceRuntime();
        const arduino = await env.createArduinoRuntime();

        // 1. Initial Uno setup
        const uno = await deviceRuntime.getDeviceByFqbn('arduino:avr:uno');
        expect(uno).toBeDefined();
        if (!uno) {
            throw new Error('Uno not found');
        }
        const unoBuild = await arduino.compileCode('void setup() {} void loop() {}', { fqbn: uno.getFQBN() });
        expect(unoBuild).toBeDefined();

        // 2. Hotplug event: ESP32 board is detected on COM3
        const connected = await arduino.listBoards();
        const esp32Board = connected.find(b => b.matching.some((m: { fqbn?: string }) => m.fqbn === 'esp32:esp32:esp32'));
        expect(esp32Board).toBeDefined();
        if (!esp32Board) {
            throw new Error('ESP32 board not found');
        }

        // 3. User switches target to ESP32 Dev Module
        const esp32Device = await deviceRuntime.getDeviceByFqbn('esp32:esp32:esp32');
        expect(esp32Device).toBeDefined();
        if (!esp32Device) {
            throw new Error('ESP32 device not found');
        }

        // 4. Invalidate build & recompile for ESP32 target
        const esp32Sketch = `
void setup() {
  Serial.begin(115200);
  Serial.println("ESP32 Ready");
}
void loop() {}
`;
        const esp32Build = await arduino.compileCode(esp32Sketch, {
            fqbn: esp32Device.getFQBN(),
            name: esp32Device.getName()
        });
        expect(esp32Build).toBeDefined();

        // 5. Upload to ESP32 port
        await arduino.uploadCode(esp32Build, {
            fqbn: esp32Device.getFQBN(),
            address: esp32Board.port
        });
        expect(env.arduinoCLI.getUploadCount()).toBe(1);
    });

    it('TC4.5: Scenario 5 — Fault Recovery & Resilience (Syntax Error Recovery -> Disconnect Handling -> Reconnect & Flash)', async () => {
        const arduino = await env.createArduinoRuntime();
        const validBoard = { fqbn: 'arduino:avr:uno', name: 'Arduino Uno' };

        // 1. Attempt compile with syntax error
        const brokenSketch = `
void setup() {
  SYNTAX_ERROR
}
void loop() {}
`;
        await expect(arduino.compileCode(brokenSketch, validBoard)).rejects.toThrow();

        // 2. User fixes code and recompiles successfully
        const fixedSketch = `
void setup() {
  pinMode(13, OUTPUT);
}
void loop() {
  digitalWrite(13, HIGH);
}
`;
        const validBuild = await arduino.compileCode(fixedSketch, validBoard);
        expect(validBuild).toBeDefined();

        // 3. Attempt upload to disconnected port
        await expect(
            arduino.uploadCode(validBuild, {
                fqbn: validBoard.fqbn,
                address: '/dev/ttyDisconnected'
            })
        ).rejects.toThrow("Port '/dev/ttyDisconnected' not found");

        // 4. Connect valid hardware port and flash successfully
        await arduino.uploadCode(validBuild, {
            fqbn: validBoard.fqbn,
            address: '/dev/ttyACM0'
        });
        expect(env.arduinoCLI.getUploadCount()).toBe(1);

        // 5. Open serial monitor to verify operation
        await arduino.openSerial({ serialPort: '/dev/ttyACM0', baudRate: 9600 });
        expect(await arduino.isSerialOpen()).toBe(true);
        await arduino.closeSerial();
    });
});
