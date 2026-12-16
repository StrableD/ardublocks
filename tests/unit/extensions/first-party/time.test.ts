import { Order } from '@ardublocks/extensions/generators/builtin';
import { defineBlocks } from '@ardublocks/extensions/sdk';
import { createExtensionTester, type ExtensionTester } from '@tests/shared/extension-tester';
import type * as Blockly from 'blockly';
import timeExtension from '@/extensions/first-party/time';
import { TimeNames } from '@/extensions/first-party/time/names';

describe('Time Extension', () => {
    let tester: ExtensionTester;

    beforeEach(async () => {
        tester = createExtensionTester();
        await tester.activateExtension(timeExtension, 'first-party.time');
    });

    afterEach(() => {
        tester.dispose();
    });

    describe('Block Configurations', () => {
        it('registers all time blocks in Blockly', () => {
            expect(tester.isBlockDefined(TimeNames.DELAY)).toBe(true);
            expect(tester.isBlockDefined(TimeNames.DELAY_MICROSECONDS)).toBe(true);
            expect(tester.isBlockDefined(TimeNames.MILLIS)).toBe(true);
            expect(tester.isBlockDefined(TimeNames.MICROS)).toBe(true);
        });

        it('instantiates millis and micros as output blocks', () => {
            const millisBlock = tester.createBlock(TimeNames.MILLIS);
            expect(millisBlock.outputConnection).not.toBeNull();

            const microsBlock = tester.createBlock(TimeNames.MICROS);
            expect(microsBlock.outputConnection).not.toBeNull();
        });

        it('instantiates delay blocks with previous and next statement connections', () => {
            const delayBlock = tester.createBlock(TimeNames.DELAY);
            expect(delayBlock.previousConnection).not.toBeNull();
            expect(delayBlock.nextConnection).not.toBeNull();

            const delayUsBlock = tester.createBlock(TimeNames.DELAY_MICROSECONDS);
            expect(delayUsBlock.previousConnection).not.toBeNull();
            expect(delayUsBlock.nextConnection).not.toBeNull();
        });
    });

    describe('Code Generators', () => {
        it('generates millis() code', () => {
            const block = tester.createBlock(TimeNames.MILLIS);
            const code = tester.generateBlockCode(block);
            expect(code).toEqual(['millis()', Order.UNARY_POSTFIX]);
        });

        it('generates micros() code', () => {
            const block = tester.createBlock(TimeNames.MICROS);
            const code = tester.generateBlockCode(block);
            expect(code).toEqual(['micros()', Order.UNARY_POSTFIX]);
        });

        it('generates delay code with fallback when duration is missing', () => {
            const block = tester.createBlock(TimeNames.DELAY);
            const code = tester.generateBlockCode(block);
            expect(code).toBe('delay(0);\n');
        });

        it('generates delayMicroseconds code with fallback when duration is missing', () => {
            const block = tester.createBlock(TimeNames.DELAY_MICROSECONDS);
            const code = tester.generateBlockCode(block);
            expect(code).toBe('delayMicroseconds(0);\n');
        });

        it('generates delay code with connected duration block', async () => {
            const numBlockDef = {
                type: 'math_number_dummy',
                message0: '%1',
                args0: [{ type: 'field_number', name: 'NUM', value: 1000 }],
                output: 'Number'
            };

            const numExt = {
                contributes: {
                    blocks: defineBlocks([numBlockDef]),
                    toolbox: { kind: 'block', type: 'math_number_dummy' },
                    generator: {
                        arduino: {
                            math_number_dummy: (b: Blockly.Block) => [String(b.getFieldValue('NUM')), Order.UNARY_POSTFIX]
                        }
                    }
                }
            };
            await tester.activateExtension(numExt, 'test.math');

            const delayBlock = tester.createBlock(TimeNames.DELAY);
            const numBlock = tester.createBlockWithFields('math_number_dummy', { NUM: 500 });
            tester.connectValueInput(delayBlock, 'DURATION', numBlock);

            const code = tester.generateBlockCode(delayBlock);
            expect(code).toBe('delay((500));\n');
        });
    });

    describe('Workflow & Workspace Code Generation', () => {
        it('generates full sketch containing delay statement', () => {
            tester.createBlock(TimeNames.DELAY);

            const workspaceCode = tester.generateWorkspaceCode();
            expect(workspaceCode).toContain('delay(0);');
            expect(workspaceCode).toContain('void setup()');
            expect(workspaceCode).toContain('void loop()');
        });
    });
});
