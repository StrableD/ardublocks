import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { ExtensionTester, createExtensionTester } from '@/tests/shared/extension-tester';
import eventsExtension from '@/extensions/builtin/events';
import variablesExtension from '@/extensions/builtin/variables';
import ioExtension from '@/extensions/first-party/io';
import serialExtension from '@/extensions/first-party/serial';
import mathExtension from '@/extensions/builtin/math';
import { EventNames } from '@/extensions/builtin/events/names';
import { IONames } from '@/extensions/first-party/io/names';
import { SerialNames } from '@/extensions/first-party/serial/names';
import { MathNames } from '@/extensions/builtin/math/names';
import { VariablesNames } from '@/extensions/builtin/variables/names';

describe('Complex Workflow Integration Test', () => {
    let tester: ExtensionTester;

    beforeEach(async () => {
        tester = createExtensionTester();
        
        await tester.activateExtension(eventsExtension, 'events');
        await tester.activateExtension(variablesExtension, 'variables');
        await tester.activateExtension(ioExtension, 'io');
        await tester.activateExtension(serialExtension, 'serial');
        await tester.activateExtension(mathExtension, 'math');
    });

    afterEach(async () => {
        await tester.deactivateExtension('math');
        await tester.deactivateExtension('serial');
        await tester.deactivateExtension('io');
        await tester.deactivateExtension('variables');
        await tester.deactivateExtension('events');
        tester.dispose();
    });

    it('should successfully generate code for a complex program involving multiple extensions', () => {
        // Create Setup block
        const setupBlock = tester.createBlock(EventNames.SETUP);
        
        // Setup: Serial.begin(9600)
        const serialBeginBlock = tester.createBlockWithFields(SerialNames.BEGIN, {
            BAUD: '9600'
        });
        tester.connectStatement(setupBlock, 'DO_SETUP', serialBeginBlock);
        
        // Setup: pinMode(2, OUTPUT)
        const pinModeBlock = tester.createBlockWithFields(IONames.PIN_MODE, {
            PIN: '2',
            MODE: 'OUTPUT'
        });
        tester.connectNext(serialBeginBlock, pinModeBlock);
        
        // Create Loop block
        const loopBlock = tester.createBlock(EventNames.LOOP);
        
        // Loop: digitalWrite(2, HIGH)
        const digitalWriteBlock = tester.createBlockWithFields(IONames.DIGITAL_WRITE, {
            PIN: '2',
            STATE: 'HIGH'
        });
        tester.connectStatement(loopBlock, 'LOOP_BODY', digitalWriteBlock);

        // Loop: set variable "sensorValue" to analogRead(A0)
        // Note: For standard blockly variables we need a variable model created first
        const workspace = tester.workspace;
        const sensorVar = workspace.createVariable('sensorValue', '', 'VAR_ID_1');

        const varSetBlock = tester.createBlockWithFields(VariablesNames.SET, {
            VAR: sensorVar.getId()
        });

        const analogReadBlock = tester.createBlockWithFields(IONames.ANALOG_READ, {
            PIN: 'A0'
        });
        tester.connectValueInput(varSetBlock, 'VALUE', analogReadBlock);
        tester.connectNext(digitalWriteBlock, varSetBlock);

        // Loop: Math addition (sensorValue + 10)
        const mathAddBlock = tester.createBlockWithFields(MathNames.ARITHMETIC, {
            OP: 'ADD'
        });
        
        const varGetBlock = tester.createBlockWithFields(VariablesNames.GET, {
            VAR: sensorVar.getId()
        });

        const numBlock = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '10' });
        
        tester.connectValueInput(mathAddBlock, 'A', varGetBlock);
        tester.connectValueInput(mathAddBlock, 'B', numBlock);
        
        // Loop: Serial.println(sensorValue + 10)
        const serialPrintBlock = tester.createBlockWithFields(SerialNames.PRINT, {
            NEW_LINE: 'TRUE'
        });
        tester.connectValueInput(serialPrintBlock, 'DATA', mathAddBlock);
        tester.connectNext(varSetBlock, serialPrintBlock);

        // Generate and verify code
        const code = tester.generateWorkspaceCode();
        
        // Verify Setup
        expect(code).toContain('void setup() {');
        expect(code).toContain('Serial.begin(9600);');
        expect(code).toContain('pinMode(2, OUTPUT);');
        
        // Verify Variables and Loop
        expect(code).toContain('int sensorValue;');
        expect(code).toContain('void loop() {');
        expect(code).toContain('digitalWrite(2, HIGH);');
        expect(code).toContain('sensorValue = analogRead(A0);');
        expect(code).toContain('Serial.println(sensorValue + 10);');
    });
});
