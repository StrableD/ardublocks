import { ExtensionTester, createExtensionTester } from '@tests/shared/extension-tester';
import { defineExtension, defineBlocks } from '@/features/extensions/sdk';
import { Order } from '@/features/extensions/generators/builtin/arduino';
import { PinType } from '@/contracts/types/Devices';

describe('ExtensionTester Framework', () => {
    let tester: ExtensionTester;

    beforeEach(() => {
        tester = createExtensionTester();
    });

    afterEach(() => {
        tester.dispose();
    });

    it('initializes context, workspace, and mock services', () => {
        expect(tester.workspace).toBeDefined();
        expect(tester.register).toBeDefined();
        expect(tester.generator).toBeDefined();
        expect(tester.context.services.device).toBeDefined();
        expect(tester.context.services.arduino).toBeDefined();
    });

    it('activates custom extensions and registers block definitions and generators', async () => {
        const dummyBlocks = defineBlocks([
            {
                type: 'test_dummy_block',
                message0: 'test %1',
                args0: [{ type: 'field_input', name: 'VAL', text: 'default' }],
                output: 'String',
                style: 'arduino_block'
            }
        ]);

        const dummyExtension = defineExtension({
            contributes: {
                blocks: dummyBlocks,
                toolbox: { kind: 'block', type: 'test_dummy_block' },
                generator: {
                    arduino: {
                        test_dummy_block: (block, gen) => {
                            const val = block.getFieldValue('VAL');
                            return [gen.quote(val), Order.UNARY_POSTFIX];
                        }
                    }
                }
            }
        });

        await tester.activateExtension(dummyExtension, 'test.dummy');

        expect(tester.isBlockDefined('test_dummy_block')).toBe(true);

        const block = tester.createBlockWithFields('test_dummy_block', { VAL: 'hello' });
        const code = tester.generateBlockCode(block);
        expect(code).toEqual(["'hello'", Order.UNARY_POSTFIX]);
    });

    it('supports connecting value inputs and statement inputs', async () => {
        const valueBlockDef = {
            type: 'test_val',
            message0: 'val %1',
            args0: [{ type: 'field_number', name: 'NUM', value: 42 }],
            output: 'Number'
        };

        const statementBlockDef = {
            type: 'test_stmt',
            message0: 'stmt %1',
            args0: [{ type: 'input_value', name: 'VAL' }],
            previousStatement: null,
            nextStatement: null
        };

        const ext = defineExtension({
            contributes: {
                blocks: [valueBlockDef, statementBlockDef],
                toolbox: { kind: 'block', type: 'test_stmt' },
                generator: {
                    arduino: {
                        test_val: (block) => [String(block.getFieldValue('NUM')), Order.ATOMIC],
                        test_stmt: (block, gen) => `doStmt(${gen.valueToCode(block, 'VAL', Order.ATOMIC)});\n`
                    }
                }
            }
        });

        await tester.activateExtension(ext, 'test.connections');

        const parent = tester.createBlock('test_stmt');
        const child = tester.createBlockWithFields('test_val', { NUM: 100 });

        tester.connectValueInput(parent, 'VAL', child);

        const parentCode = tester.generateBlockCode(parent);
        expect(parentCode).toBe('doStmt(100);\n');
    });

    it('configures custom pins for mock device service', () => {
        const customTester = createExtensionTester({
            pins: [
                { pinId: 'D10', type: [PinType.DIGITAL, PinType.PWM], label: 'Pin 10' }
            ]
        });

        const device = customTester.context.services.device.getCurrentDevice();
        expect(device).toBeDefined();
        expect(device?.getPins()).toEqual([
            { pinId: 'D10', type: [PinType.DIGITAL, PinType.PWM], label: 'Pin 10' }
        ]);

        customTester.dispose();
    });

    it('compiles valid Arduino sketch code with compileCode', async () => {
        const result = await tester.compileCode('void setup() {} void loop() {}');
        expect(result).toBeDefined();
    });
});

