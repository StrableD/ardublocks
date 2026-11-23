/**
 * @vitest-environment jsdom
 */

import { PinType } from '@ardublocks/devices';
import { Order } from '@ardublocks/extensions/generators/builtin';
import { defineBlocks, defineExtension } from '@ardublocks/extensions/sdk';
import { createExtensionTester, type ExtensionTester } from '@tests/shared/extension-tester';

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
        expect(code).toEqual(['"hello"', Order.UNARY_POSTFIX]);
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
                        test_val: block => [String(block.getFieldValue('NUM')), Order.ATOMIC],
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
            pins: [{ pinId: 'D10', type: [PinType.DIGITAL, PinType.PWM], label: 'Pin 10' }]
        });

        const device = customTester.context.services.device.getCurrentDevice();
        expect(device).toBeDefined();
        expect(device?.getPins()).toEqual([{ pinId: 'D10', type: [PinType.DIGITAL, PinType.PWM], label: 'Pin 10' }]);

        customTester.dispose();
    });

    it('compiles valid Arduino sketch code with compileCode', async () => {
        const result = await tester.compileCode('void setup() {} void loop() {}');
        expect(result).toBeDefined();
    });

    it('handles mutation xml and extra state serialization helpers', async () => {
        const dummyBlocks = defineBlocks([
            {
                type: 'test_mutator_block',
                message0: 'mutator block',
                style: 'arduino_block'
            }
        ]);
        const ext = defineExtension({
            contributes: {
                blocks: dummyBlocks
            }
        });
        await tester.activateExtension(ext, 'test.mutator');

        const block = tester.createBlock('test_mutator_block');

        // Initially without mutation methods
        expect(tester.getMutationXml(block)).toBeNull();
        expect(tester.getExtraState(block)).toBeNull();

        interface BlockWithMutators extends Blockly.Block {
            mutationToDom?: ReturnType<typeof vi.fn>;
            domToMutation?: ReturnType<typeof vi.fn>;
            saveExtraState?: ReturnType<typeof vi.fn>;
            loadExtraState?: ReturnType<typeof vi.fn>;
        }

        const mockBlock = block as unknown as BlockWithMutators;

        // With mutation methods attached
        const mockDom = document.createElement('mutation');
        mockDom.setAttribute('items', '3');
        mockBlock.mutationToDom = vi.fn().mockReturnValue(mockDom);
        mockBlock.domToMutation = vi.fn();

        expect(tester.getMutationXml(block)).toBe(mockDom);
        tester.applyMutationXml(block, mockDom);
        expect(mockBlock.domToMutation).toHaveBeenCalledWith(mockDom);

        // With extra state methods attached
        const mockState = { itemCount: 5 };
        mockBlock.saveExtraState = vi.fn().mockReturnValue(mockState);
        mockBlock.loadExtraState = vi.fn();

        expect(tester.getExtraState(block)).toEqual(mockState);
        tester.applyExtraState(block, mockState);
        expect(mockBlock.loadExtraState).toHaveBeenCalledWith(mockState);
    });

    it('loads workspace from JSON serialization', async () => {
        const dummyBlocks = defineBlocks([
            {
                type: 'test_json_block',
                message0: 'json block',
                style: 'arduino_block'
            }
        ]);
        const ext = defineExtension({
            contributes: {
                blocks: dummyBlocks
            }
        });
        await tester.activateExtension(ext, 'test.json');

        const jsonState = {
            blocks: {
                languageVersion: 0,
                blocks: [
                    {
                        type: 'test_json_block',
                        id: 'block_1',
                        x: 10,
                        y: 20
                    }
                ]
            }
        };

        tester.loadWorkspaceFromJson(jsonState);
        const allBlocks = tester.workspace.getAllBlocks(false);
        expect(allBlocks.length).toBe(1);
        expect(allBlocks[0].type).toBe('test_json_block');
    });
});
