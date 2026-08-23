import { describe, it, expect, beforeEach } from 'vitest';
import { createTestEnvironment, type TestEnvironment } from '../../../harness';

describe('Tier 2: Code Compilation Boundary & Corner Cases E2E', () => {
    let env: TestEnvironment;

    beforeEach(() => {
        env = createTestEnvironment();
    });

    it('TC2.7: should catch and report C++ syntax error during compilation', async () => {
        const arduino = await env.createArduinoRuntime();
        const invalidSketch = `
void setup() {
  undeclared_function();
}
void loop() {}
`;

        await expect(arduino.compileCode(invalidSketch, { fqbn: 'arduino:avr:uno' })).rejects.toThrow(
            "Compilation error: 'undeclared_function' was not declared in this scope"
        );
    });

    it('TC2.8: should fail compilation with missing header message when library is not installed', async () => {
        const arduino = await env.createArduinoRuntime();
        const sketchWithMissingLib = `
#include <NonExistentLib.h>

void setup() {}
void loop() {}
`;

        await expect(arduino.compileCode(sketchWithMissingLib, { fqbn: 'arduino:avr:uno' })).rejects.toThrow(
            'NonExistentLib.h: No such file or directory. Please install the required library.'
        );
    });

    it('TC2.9: should fail compilation if target platform toolchain is not installed', async () => {
        const arduino = await env.createArduinoRuntime();
        const sketch = 'void setup() {} void loop() {}';

        // arduino:samd is not installed by default in test environment
        await expect(
            arduino.compileCode(sketch, { fqbn: 'arduino:samd:mkr1000', name: 'Arduino MKR1000' })
        ).rejects.toThrow("Platform 'arduino:samd' is not installed for board 'arduino:samd:mkr1000'");
    });

    it('TC2.10: should compile completely empty sketch without crashing', async () => {
        const arduino = await env.createArduinoRuntime();
        const emptySketch = '';

        const buildPath = await arduino.compileCode(emptySketch, { fqbn: 'arduino:avr:uno' });
        expect(buildPath).toBeDefined();
    });

    it('TC2.11: should correctly compile sketch containing Unicode strings and special escape characters', async () => {
        const arduino = await env.createArduinoRuntime();
        const unicodeSketch = `
void setup() {
  Serial.begin(9600);
  Serial.println("Hello, 🌍 World! Привет! \t\r\n \\ ' \"");
}
void loop() {}
`;

        const buildPath = await arduino.compileCode(unicodeSketch, { fqbn: 'arduino:avr:uno' });
        expect(buildPath).toBeDefined();
    });

    it('TC2.12: should reject compilation when board FQBN is missing or malformed', async () => {
        const arduino = await env.createArduinoRuntime();
        const sketch = 'void setup() {} void loop() {}';

        await expect(arduino.compileCode(sketch, { fqbn: '', name: 'Invalid Board' })).rejects.toThrow(
            'Target board FQBN is required for compilation'
        );
    });
});
