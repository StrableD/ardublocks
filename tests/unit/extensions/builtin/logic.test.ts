import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { ExtensionTester } from '@tests/shared/extension-tester';
import logicExtension from '@/extensions/builtin/logic';
import { LogicNames } from '@/extensions/builtin/logic/names';

describe('Builtin Extension: Logic', () => {
    let tester: ExtensionTester;

    beforeEach(async () => {
        tester = new ExtensionTester();
        await tester.activateExtension(logicExtension, 'logic');
    });

    afterEach(async () => {
        await tester.deactivateExtension('logic');
    });

    it('should define all logic block types', () => {
        expect(tester.isBlockDefined(LogicNames.IF)).toBe(true);
        expect(tester.isBlockDefined(LogicNames.IF_ELSE)).toBe(true);
        expect(tester.isBlockDefined(LogicNames.BOOLEAN)).toBe(true);
        expect(tester.isBlockDefined(LogicNames.COMPARE)).toBe(true);
        expect(tester.isBlockDefined(LogicNames.OPERATION)).toBe(true);
        expect(tester.isBlockDefined(LogicNames.NEGATE)).toBe(true);
        expect(tester.isBlockDefined(LogicNames.NULL)).toBe(true);
        expect(tester.isBlockDefined(LogicNames.TERNARY)).toBe(true);
    });

    describe('logic_boolean', () => {
        it('generates true', () => {
            const block = tester.createBlockWithFields(LogicNames.BOOLEAN, { BOOL: 'TRUE' });
            const code = tester.generator.blockToCode(block) as [string, number];
            expect(code[0]).toBe('true');
        });

        it('generates false', () => {
            const block = tester.createBlockWithFields(LogicNames.BOOLEAN, { BOOL: 'FALSE' });
            const code = tester.generator.blockToCode(block) as [string, number];
            expect(code[0]).toBe('false');
        });
    });

    describe('logic_compare', () => {
        it('generates equality check', () => {
            const block = tester.createBlockWithFields(LogicNames.COMPARE, { OP: 'EQ' });
            const code = tester.generator.blockToCode(block) as [string, number];
            expect(code[0]).toBe('0 == 0'); // assuming default inputs or unattached inputs return '0' or empty
        });

        it('generates comparison with connected inputs', () => {
            const block = tester.createBlockWithFields(LogicNames.COMPARE, { OP: 'GT' });
            const a = tester.createBlockWithFields(LogicNames.BOOLEAN, { BOOL: 'TRUE' });
            const b = tester.createBlockWithFields(LogicNames.BOOLEAN, { BOOL: 'FALSE' });
            tester.connectValueInput(block, 'A', a);
            tester.connectValueInput(block, 'B', b);
            
            const code = tester.generator.blockToCode(block) as [string, number];
            expect(code[0]).toBe('true > false');
        });
    });

    describe('logic_operation', () => {
        it('generates AND operation', () => {
            const block = tester.createBlockWithFields(LogicNames.OPERATION, { OP: 'AND' });
            const code = tester.generator.blockToCode(block) as [string, number];
            expect(code[0]).toBe('false && false');
        });

        it('generates OR operation with inputs', () => {
            const block = tester.createBlockWithFields(LogicNames.OPERATION, { OP: 'OR' });
            const a = tester.createBlockWithFields(LogicNames.BOOLEAN, { BOOL: 'TRUE' });
            tester.connectValueInput(block, 'A', a);
            
            const code = tester.generator.blockToCode(block) as [string, number];
            expect(code[0]).toBe('true || false');
        });
    });

    describe('logic_negate', () => {
        it('generates NOT operation', () => {
            const block = tester.createBlock(LogicNames.NEGATE);
            const a = tester.createBlockWithFields(LogicNames.BOOLEAN, { BOOL: 'TRUE' });
            tester.connectValueInput(block, 'BOOL', a);
            
            const code = tester.generator.blockToCode(block) as [string, number];
            expect(code[0]).toBe('!true');
        });
    });

    describe('logic_null', () => {
        it('generates NULL', () => {
            const block = tester.createBlock(LogicNames.NULL);
            const code = tester.generator.blockToCode(block) as [string, number];
            expect(code[0]).toBe('NULL');
        });
    });

    describe('logic_ternary', () => {
        it('generates ternary operation', () => {
            const block = tester.createBlock(LogicNames.TERNARY);
            const cond = tester.createBlockWithFields(LogicNames.BOOLEAN, { BOOL: 'TRUE' });
            tester.connectValueInput(block, 'IF', cond);
            
            const code = tester.generator.blockToCode(block) as [string, number];
            expect(code[0]).toBe('true ? false : false');
        });
    });

    describe('controls_if', () => {
        it('generates empty if statement', () => {
            const block = tester.createBlock(LogicNames.IF);
            const code = tester.generator.blockToCode(block) as string;
            expect(code).toBe('if (false) {\n}\n');
        });
        
        it('generates if statement with condition', () => {
            const block = tester.createBlock(LogicNames.IF);
            const cond = tester.createBlockWithFields(LogicNames.BOOLEAN, { BOOL: 'TRUE' });
            tester.connectValueInput(block, 'IF0', cond);
            
            const code = tester.generator.blockToCode(block) as string;
            expect(code).toBe('if (true) {\n}\n');
        });
        
        // Edge cases like mutators for else-if and else are harder to test manually without mutator triggers,
        // but we test the basic code generation behavior here.
    });
});
