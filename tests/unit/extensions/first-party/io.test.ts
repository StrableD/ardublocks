import { ExtensionTester, createExtensionTester } from '@tests/shared/extension-tester';
import ioExtension from '@/extensions/first-party/io';
import { IONames } from '@/extensions/first-party/io/names';
import eventsExtension from '@/extensions/builtin/events';
import { EventNames } from '@/extensions/builtin/events/names';
import { Order } from '@/features/extensions/generators/builtin/arduino';
import { PinType } from '@/contracts/types/Devices';

describe('IO Extension', () => {
    let tester: ExtensionTester;

    const testPins = [
        { pinId: 13, type: [PinType.DIGITAL], label: 'LED_BUILTIN' },
        { pinId: 3, type: [PinType.DIGITAL, PinType.PWM], label: 'PWM Pin 3' },
        { pinId: 'A0', type: [PinType.ANALOG], label: 'Analog 0' }
    ];

    beforeEach(async () => {
        tester = createExtensionTester({ pins: testPins });
        await tester.activateExtension(ioExtension, 'first-party.io');
        await tester.activateExtension(eventsExtension, 'builtin.events');
    });

    afterEach(() => {
        tester.dispose();
    });

    describe('Block Configurations', () => {
        it('registers all IO blocks in Blockly', () => {
            expect(tester.isBlockDefined(IONames.DIGITAL_READ)).toBe(true);
            expect(tester.isBlockDefined(IONames.DIGITAL_WRITE)).toBe(true);
            expect(tester.isBlockDefined(IONames.PIN_MODE)).toBe(true);
            expect(tester.isBlockDefined(IONames.ANALOG_READ)).toBe(true);
            expect(tester.isBlockDefined(IONames.ANALOG_WRITE)).toBe(true);
        });

        it('populates digital read dropdown with digital pins', () => {
            const block = tester.createBlock(IONames.DIGITAL_READ);
            const options = tester.getDropdownOptions(block, 'PIN');
            expect(options).toEqual([
                ['LED_BUILTIN', '13'],
                ['PWM Pin 3', '3']
            ]);
        });

        it('populates analog read dropdown with analog pins', () => {
            const block = tester.createBlock(IONames.ANALOG_READ);
            const options = tester.getDropdownOptions(block, 'PIN');
            expect(options).toEqual([
                ['Analog 0', 'A0']
            ]);
        });

        it('populates analog write dropdown with PWM pins', () => {
            const block = tester.createBlock(IONames.ANALOG_WRITE);
            const options = tester.getDropdownOptions(block, 'PIN');
            expect(options).toEqual([
                ['PWM Pin 3', '3']
            ]);
        });

        it('handles fallback when device has no matching pins', async () => {
            const emptyTester = createExtensionTester({ pins: [] });
            await emptyTester.activateExtension(ioExtension, 'first-party.io');

            const block = emptyTester.createBlock(IONames.DIGITAL_READ);
            const options = emptyTester.getDropdownOptions(block, 'PIN');
            expect(options).toEqual([['Select a board first', '__no_device__']]);

            emptyTester.dispose();
        });
    });

    describe('Code Generators', () => {
        it('generates digitalRead code', () => {
            const block = tester.createBlockWithFields(IONames.DIGITAL_READ, { PIN: '13' });
            const code = tester.generateBlockCode(block);
            expect(code).toEqual(['digitalRead(13)', Order.UNARY_POSTFIX]);
        });

        it('generates digitalWrite code', () => {
            const block = tester.createBlockWithFields(IONames.DIGITAL_WRITE, { PIN: '13', VALUE: 'HIGH' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('digitalWrite(13, HIGH);\n');
        });

        it('generates pinMode code', () => {
            const block = tester.createBlockWithFields(IONames.PIN_MODE, { PIN: '13', MODE: 'OUTPUT' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('pinMode(13, OUTPUT);\n');
        });

        it('generates analogRead code', () => {
            const block = tester.createBlockWithFields(IONames.ANALOG_READ, { PIN: 'A0' });
            const code = tester.generateBlockCode(block);
            expect(code).toEqual(['analogRead(A0)', Order.UNARY_POSTFIX]);
        });

        it('generates analogWrite code', () => {
            const block = tester.createBlockWithFields(IONames.ANALOG_WRITE, { PIN: '3', VALUE: '128' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('analogWrite(3, 128);\n');
        });

        it('suppresses code generation when no device is selected', async () => {
            const emptyTester = createExtensionTester({ pins: [] });
            await emptyTester.activateExtension(ioExtension, 'first-party.io');

            const block = emptyTester.createBlock(IONames.DIGITAL_WRITE);
            const code = emptyTester.generateBlockCode(block);
            expect(code).toBe('');

            emptyTester.dispose();
        });
    });

    describe('Workflow & Workspace Code Generation and Compilation', () => {
        it('generates setup and loop code for connected IO blocks and compiles with arduino-cli', async () => {
            const setupBlock = tester.createBlock(EventNames.SETUP);
            const pinModeBlock = tester.createBlockWithFields(IONames.PIN_MODE, { PIN: '13', MODE: 'OUTPUT' });
            const digitalWriteBlock = tester.createBlockWithFields(IONames.DIGITAL_WRITE, { PIN: '13', VALUE: 'HIGH' });

            tester.connectStatement(setupBlock, 'DO_SETUP', pinModeBlock);
            tester.connectNext(pinModeBlock, digitalWriteBlock);

            const workspaceCode = tester.generateWorkspaceCode();
            expect(workspaceCode).toContain('pinMode(13, OUTPUT);');
            expect(workspaceCode).toContain('digitalWrite(13, HIGH);');
            expect(workspaceCode).toContain('void setup()');
            expect(workspaceCode).toContain('void loop()');

            await expect(tester.compileCode(workspaceCode)).resolves.toBeDefined();
        });
    });
});

