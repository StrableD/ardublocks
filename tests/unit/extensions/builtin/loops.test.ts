import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ExtensionTester } from '@tests/shared/extension-tester';
import loopsExtension from '@/extensions/builtin/loops';
import { LoopsNames } from '@/extensions/builtin/loops/names';

describe('Builtin Extension: Loops', () => {
    let tester: ExtensionTester;

    beforeEach(async () => {
        tester = new ExtensionTester();
        await tester.activateExtension(loopsExtension, 'loops');
    });

    afterEach(async () => {
        await tester.deactivateExtension('loops');
    });

    it('should define all loops block types', () => {
        expect(tester.isBlockDefined(LoopsNames.REPEAT_EXT)).toBe(true);
        expect(tester.isBlockDefined(LoopsNames.REPEAT)).toBe(true);
        expect(tester.isBlockDefined(LoopsNames.WHILE_UNTIL)).toBe(true);
        expect(tester.isBlockDefined(LoopsNames.FOR)).toBe(true);
        expect(tester.isBlockDefined(LoopsNames.FOR_EACH)).toBe(true);
        expect(tester.isBlockDefined(LoopsNames.FLOW_STATEMENTS)).toBe(true);
    });

    describe('controls_repeat_ext', () => {
        it('generates repeat loop code with default values', () => {
            const block = tester.createBlock(LoopsNames.REPEAT_EXT);
            const code = tester.generateBlockCode(block) as string;
            // Depending on unattached inputs, it might evaluate to 0 or empty string.
            expect(code).toContain('for (int count = 0; count < int(); count++) {');
        });
    });

    describe('controls_repeat', () => {
        it('generates repeat loop with specified times', () => {
            const block = tester.createBlockWithFields(LoopsNames.REPEAT, { TIMES: '5' });
            const code = tester.generateBlockCode(block) as string;
            expect(code).toBe('for (int count = 0; count < 5; count++) {\n  }\n');
        });
    });

    describe('controls_whileUntil', () => {
        it('generates while loop', () => {
            const block = tester.createBlockWithFields(LoopsNames.WHILE_UNTIL, { MODE: 'WHILE' });
            const code = tester.generateBlockCode(block) as string;
            expect(code).toBe('while (false) {\n  }\n');
        });

        it('generates do-while (until) loop', () => {
            const block = tester.createBlockWithFields(LoopsNames.WHILE_UNTIL, { MODE: 'UNTIL' });
            const code = tester.generateBlockCode(block) as string;
            expect(code).toBe('do {\n  } while (false);\n');
        });
    });

    describe('controls_for', () => {
        it('generates for loop with variables', () => {
            const block = tester.createBlock(LoopsNames.FOR);
            tester.workspace.getVariableMap().createVariable('i', 'int');
            block.setFieldValue(tester.workspace.getVariableMap().getAllVariables()[0].getId(), 'VAR');

            const code = tester.generateBlockCode(block) as string;
            expect(code).toContain('for (int');
            expect(code).toContain('<=');
        });
    });

    describe('controls_forEach', () => {
        it('generates range-based for loop with initializer_list', () => {
            const block = tester.createBlock(LoopsNames.FOR_EACH);
            tester.workspace.getVariableMap().createVariable('j', 'int');
            block.setFieldValue(tester.workspace.getVariableMap().getAllVariables()[0].getId(), 'VAR');

            const code = tester.generateBlockCode(block) as string;
            expect(code).toContain('for (auto');
            expect(tester.generator._definitions['initializer_list']).toBeDefined();
        });
    });

    describe('controls_flow_statements', () => {
        it('generates break statement', () => {
            const block = tester.createBlockWithFields(LoopsNames.FLOW_STATEMENTS, { FLOW: 'BREAK' });
            const code = tester.generateBlockCode(block) as string;
            expect(code).toBe('break;\n');
        });

        it('generates continue statement', () => {
            const block = tester.createBlockWithFields(LoopsNames.FLOW_STATEMENTS, { FLOW: 'CONTINUE' });
            const code = tester.generateBlockCode(block) as string;
            expect(code).toBe('continue;\n');
        });
    });
});
