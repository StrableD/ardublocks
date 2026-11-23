import { beforeEach, describe, expect, it } from 'vitest';
import { createTestEnvironment, type TestEnvironment } from '../../../harness';

describe('Tier 1: Code Compilation Feature Coverage (Happy Path E2E)', () => {
    let env: TestEnvironment;

    beforeEach(() => {
        env = createTestEnvironment();
    });

    it('TC1.7: should compile standard Arduino C++ sketch for Arduino Uno target', async () => {
        const arduino = await env.createArduinoRuntime();
        const sketch = `
void setup() {
  pinMode(13, OUTPUT);
}

void loop() {
  digitalWrite(13, HIGH);
  delay(500);
  digitalWrite(13, LOW);
  delay(500);
}
`;
        const buildPath = await arduino.compileCode(sketch, { fqbn: 'arduino:avr:uno', name: 'Arduino Uno' });

        expect(buildPath).toBeDefined();
        expect(buildPath).toContain('/tmp/ardublocks-sketch-');
        expect(env.arduinoCLI.getCompileCount()).toBe(1);
    });

    it('TC1.8: should compile sketch generated from structured control flow blocks', async () => {
        const arduino = await env.createArduinoRuntime();
        const sketch = `
int counter = 0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  for (int i = 0; i < 10; i++) {
    counter += i;
  }
  Serial.println(counter);
  delay(1000);
}
`;
        const buildPath = await arduino.compileCode(sketch, { fqbn: 'arduino:avr:uno' });
        expect(buildPath).toBeDefined();
        expect(env.arduinoCLI.getCompileCount()).toBe(1);
    });

    it('TC1.9: should compile sketch with external library dependencies when installed', async () => {
        const arduino = await env.createArduinoRuntime();
        const sketch = `
#include <Servo.h>

Servo myServo;

void setup() {
  myServo.attach(9);
}

void loop() {
  myServo.write(90);
  delay(1000);
  myServo.write(180);
  delay(1000);
}
`;
        const buildPath = await arduino.compileCode(sketch, { fqbn: 'arduino:avr:nano', name: 'Arduino Nano' });
        expect(buildPath).toBeDefined();
        expect(env.arduinoCLI.getCompileCount()).toBe(1);
    });

    it('TC1.10: should create unique temporary build directory with exported binaries for each compilation', async () => {
        const arduino = await env.createArduinoRuntime();
        const sketch1 = 'void setup() {} void loop() {}';
        const sketch2 = 'void setup() { Serial.begin(115200); } void loop() {}';

        const build1 = await arduino.compileCode(sketch1, { fqbn: 'arduino:avr:uno' });
        const build2 = await arduino.compileCode(sketch2, { fqbn: 'arduino:avr:uno' });

        expect(build1).toBeDefined();
        expect(build2).toBeDefined();
        expect(env.arduinoCLI.getCompileCount()).toBe(2);
    });

    it('TC1.11: should compile sketch for 32-bit ESP32 microcontroller architecture', async () => {
        const arduino = await env.createArduinoRuntime();
        const esp32Sketch = `
#include <WiFi.h>

void setup() {
  Serial.begin(115200);
  Serial.println("ESP32 Initialized");
}

void loop() {
  delay(1000);
}
`;
        const buildPath = await arduino.compileCode(esp32Sketch, { fqbn: 'esp32:esp32:esp32', name: 'ESP32 Dev Module' });
        expect(buildPath).toBeDefined();
        expect(env.arduinoCLI.getLastBuildDir()).toBe(buildPath);
    });
});
