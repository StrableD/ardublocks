import { Order } from '@ardublocks/extensions/generators/builtin';
import { defineBlocks } from '@ardublocks/extensions/sdk';
import { createExtensionTester, type ExtensionTester } from '@tests/shared/extension-tester';
import type * as Blockly from 'blockly';
import eventsExtension from '@/extensions/builtin/events';
import { EventNames } from '@/extensions/builtin/events/names';
import serialExtension from '@/extensions/first-party/serial';
import { SerialNames } from '@/extensions/first-party/serial/names';

describe('Serial Extension', () => {
    let tester: ExtensionTester;

    beforeEach(async () => {
        tester = createExtensionTester();
        await tester.activateExtension(serialExtension, 'first-party.serial');
        await tester.activateExtension(eventsExtension, 'builtin.events');
    });

    afterEach(() => {
        tester.dispose();
    });

    describe('Block Configurations', () => {
        it('registers all serial blocks in Blockly', () => {
            expect(tester.isBlockDefined(SerialNames.BEGIN)).toBe(true);
            expect(tester.isBlockDefined(SerialNames.END)).toBe(true);
            expect(tester.isBlockDefined(SerialNames.PEEK)).toBe(true);
            expect(tester.isBlockDefined(SerialNames.FLUSH)).toBe(true);
            expect(tester.isBlockDefined(SerialNames.WRITE)).toBe(true);
            expect(tester.isBlockDefined(SerialNames.AVAILABLE)).toBe(true);
            expect(tester.isBlockDefined(SerialNames.PRINT)).toBe(true);
            expect(tester.isBlockDefined(SerialNames.READ)).toBe(true);
            expect(tester.isBlockDefined(SerialNames.PARSE)).toBe(true);
            expect(tester.isBlockDefined(SerialNames.FIND)).toBe(true);
        });

        it('dynamically sets output type on serial_available validation', () => {
            const block = tester.createBlock(SerialNames.AVAILABLE);
            block.setFieldValue('PORT', 'TYPE');
            expect(block.outputConnection).not.toBeNull();

            block.setFieldValue('READ', 'TYPE');
            expect(block.outputConnection).not.toBeNull();
        });

        it('dynamically updates read block output or statement mode based on type', () => {
            const block = tester.createBlock(SerialNames.READ);

            block.setFieldValue('INT', 'TYPE');
            expect(block.outputConnection).not.toBeNull();

            block.setFieldValue('STRING', 'TYPE');
            expect(block.outputConnection).not.toBeNull();

            block.setFieldValue('BYTES', 'TYPE');
            expect(block.previousConnection).not.toBeNull();
            expect(block.nextConnection).not.toBeNull();
        });
    });

    describe('Code Generators', () => {
        it('generates Serial.begin code with default fallback', () => {
            const block = tester.createBlock(SerialNames.BEGIN);
            const code = tester.generateBlockCode(block);
            expect(code).toBe('Serial.begin(9600);\n');
        });

        it('generates Serial.begin code with connected baud rate value input', async () => {
            const baudBlockDef = {
                type: 'baud_num',
                message0: '%1',
                args0: [{ type: 'field_number', name: 'NUM', value: 115200 }],
                output: 'Number'
            };

            await tester.activateExtension(
                {
                    contributes: {
                        blocks: defineBlocks([baudBlockDef]),
                        toolbox: { kind: 'block', type: 'baud_num' },
                        generator: {
                            arduino: {
                                baud_num: (b: Blockly.Block) => [String(b.getFieldValue('NUM')), Order.ATOMIC]
                            }
                        }
                    }
                },
                'test.baud'
            );

            const beginBlock = tester.createBlock(SerialNames.BEGIN);
            const numBlock = tester.createBlockWithFields('baud_num', { NUM: 115200 });
            tester.connectValueInput(beginBlock, 'BAUD_RATE', numBlock);

            const code = tester.generateBlockCode(beginBlock);
            expect(code).toBe('Serial.begin(115200);\n');
        });

        it('generates Serial.end code', () => {
            const block = tester.createBlock(SerialNames.END);
            const code = tester.generateBlockCode(block);
            expect(code).toBe('Serial.end();\n');
        });

        it('generates Serial.peek code', () => {
            const block = tester.createBlock(SerialNames.PEEK);
            const code = tester.generateBlockCode(block);
            expect(code).toEqual(['Serial.peek()', Order.UNARY_POSTFIX]);
        });

        it('generates Serial.flush code', () => {
            const block = tester.createBlock(SerialNames.FLUSH);
            const code = tester.generateBlockCode(block);
            expect(code).toBe('Serial.flush();\n');
        });

        it('generates Serial.write code', () => {
            const block = tester.createBlock(SerialNames.WRITE);
            const code = tester.generateBlockCode(block);
            expect(code).toBe('Serial.write("0");\n');
        });

        it('generates Serial.available code for PORT, READ, and WRITE modes', () => {
            const portBlock = tester.createBlockWithFields(SerialNames.AVAILABLE, { TYPE: 'PORT' });
            expect(tester.generateBlockCode(portBlock)).toEqual(['Serial', Order.ATOMIC]);

            const readBlock = tester.createBlockWithFields(SerialNames.AVAILABLE, { TYPE: 'READ' });
            expect(tester.generateBlockCode(readBlock)).toEqual(['Serial.available()', Order.UNARY_POSTFIX]);

            const writeBlock = tester.createBlockWithFields(SerialNames.AVAILABLE, { TYPE: 'WRITE' });
            expect(tester.generateBlockCode(writeBlock)).toEqual(['Serial.availableForWrite()', Order.UNARY_POSTFIX]);
        });

        it('generates Serial.print and Serial.println code', () => {
            const printBlock = tester.createBlockWithFields(SerialNames.PRINT, { VALUE: 'Hello', NEWLINE: 'FALSE' });
            expect(tester.generateBlockCode(printBlock)).toBe('Serial.print("Hello");\n');

            const printlnBlock = tester.createBlockWithFields(SerialNames.PRINT, { VALUE: 'World', NEWLINE: 'TRUE' });
            expect(tester.generateBlockCode(printlnBlock)).toBe('Serial.println("World");\n');
        });

        it('generates Serial.read code for INT, STRING, and BYTES modes', () => {
            const intReadBlock = tester.createBlockWithFields(SerialNames.READ, { TYPE: 'INT' });
            expect(tester.generateBlockCode(intReadBlock)).toEqual(['Serial.read()', Order.UNARY_POSTFIX]);

            const stringReadBlock = tester.createBlock(SerialNames.READ);
            stringReadBlock.setFieldValue('STRING', 'TYPE');
            expect(tester.generateBlockCode(stringReadBlock)).toEqual(['Serial.readString()', Order.UNARY_POSTFIX]);

            const stringUntilBlock = tester.createBlock(SerialNames.READ);
            stringUntilBlock.setFieldValue('STRING', 'TYPE');
            stringUntilBlock.setFieldValue('TRUE', 'UNTIL');
            stringUntilBlock.setFieldValue('\\n', 'TERMINATOR');
            expect(tester.generateBlockCode(stringUntilBlock)).toEqual(['Serial.readStringUntil("\\\\n")', 1]);

            const bytesReadBlock = tester.createBlock(SerialNames.READ);
            bytesReadBlock.setFieldValue('BYTES', 'TYPE');
            bytesReadBlock.setFieldValue('10', 'LENGTH');
            expect(tester.generateBlockCode(bytesReadBlock)).toBe('Serial.readBytes(buffer, 10);\n');
        });

        it('generates Serial.parseInt and Serial.parseFloat code', () => {
            const parseIntBlock = tester.createBlockWithFields(SerialNames.PARSE, { TYPE: 'INT' });
            expect(tester.generateBlockCode(parseIntBlock)).toEqual(['Serial.parseInt()', Order.UNARY_POSTFIX]);

            const parseFloatBlock = tester.createBlockWithFields(SerialNames.PARSE, { TYPE: 'FLOAT' });
            expect(tester.generateBlockCode(parseFloatBlock)).toEqual(['Serial.parseFloat()', Order.UNARY_POSTFIX]);
        });

        it('generates Serial.find and Serial.findUntil code', () => {
            const findBlock = tester.createBlockWithFields(SerialNames.FIND, { TARGET: 'OK' });
            expect(tester.generateBlockCode(findBlock)).toEqual(['Serial.find("OK")', 1]);
            const findUntilBlock = tester.createBlock(SerialNames.FIND);
            findUntilBlock.setFieldValue('OK', 'TARGET');
            findUntilBlock.setFieldValue('TRUE', 'UNTIL');
            findUntilBlock.setFieldValue('\\n', 'TERMINATOR');
            expect(tester.generateBlockCode(findUntilBlock)).toEqual(['Serial.findUntil("OK", "\\\\n")', 1]);
        });
    });

    describe('Workflow & Workspace Code Generation and Compilation', () => {
        it('generates serial communication workflow code and compiles with arduino-cli', async () => {
            const setupBlock = tester.createBlock(EventNames.SETUP);
            const beginBlock = tester.createBlock(SerialNames.BEGIN);
            const printBlock = tester.createBlockWithFields(SerialNames.PRINT, { VALUE: 'Ready', NEWLINE: 'TRUE' });

            tester.connectStatement(setupBlock, 'DO_SETUP', beginBlock);
            tester.connectNext(beginBlock, printBlock);

            const workspaceCode = tester.generateWorkspaceCode();
            expect(workspaceCode).toContain('Serial.begin(9600);');
            expect(workspaceCode).toContain('Serial.println("Ready");');
            expect(workspaceCode).toContain('void setup()');
            expect(workspaceCode).toContain('void loop()');

            await expect(tester.compileCode(workspaceCode)).resolves.toBeDefined();
        });
    });
});
