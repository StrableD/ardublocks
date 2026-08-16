import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createExtensionTester, ExtensionTester } from '../../../shared/extension-tester';
import mathExtension from '../../../../src/extensions/builtin/math';
import variablesExtension from '../../../../src/extensions/builtin/variables';
import { MathNames } from '../../../../src/extensions/builtin/math/names';
import { VariablesNames } from '../../../../src/extensions/builtin/variables/names';

describe('Math Extension', () => {
    let tester: ExtensionTester;

    beforeEach(async () => {
        tester = createExtensionTester();
        await tester.activateExtension(mathExtension, 'math');
        await tester.activateExtension(variablesExtension, 'variables');
    });

    afterEach(async () => {
        await tester.deactivateExtension('variables');
        await tester.deactivateExtension('math');
        tester.dispose();
    });

    it('generates math_number', () => {
        const block = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '42' });
        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('42');
    });

    it('generates math_arithmetic (ADD)', () => {
        const block = tester.createBlockWithFields(MathNames.ARITHMETIC, { OP: 'ADD' });
        const a = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '10' });
        const b = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '5' });
        tester.connectValueInput(block, 'A', a);
        tester.connectValueInput(block, 'B', b);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('10 + 5');
    });

    it('generates math_arithmetic (POWER)', () => {
        const block = tester.createBlockWithFields(MathNames.ARITHMETIC, { OP: 'POWER' });
        const a = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '2' });
        const b = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '3' });
        tester.connectValueInput(block, 'A', a);
        tester.connectValueInput(block, 'B', b);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('pow(2, 3)');
    });

    it('generates math_single (ROOT)', () => {
        const block = tester.createBlockWithFields(MathNames.SINGLE, { OP: 'ROOT' });
        const num = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '16' });
        tester.connectValueInput(block, 'NUM', num);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('sqrt(16)');
    });

    it('generates math_trig (SIN)', () => {
        const block = tester.createBlockWithFields(MathNames.TRIG, { OP: 'SIN' });
        const num = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '90' });
        tester.connectValueInput(block, 'NUM', num);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('sin(90)');
    });

    it('generates math_constant (PI)', () => {
        const block = tester.createBlockWithFields(MathNames.CONSTANT, { CONSTANT: 'PI' });
        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('M_PI');
    });

    it('generates math_number_property (EVEN)', () => {
        const block = tester.createBlockWithFields(MathNames.NUMBER_PROPERTY, { PROPERTY: 'EVEN' });
        const num = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '4' });
        tester.connectValueInput(block, 'NUMBER_TO_CHECK', num);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('4 & 1 ? false : true');
    });

    it('generates math_number_property (PRIME)', () => {
        const block = tester.createBlockWithFields(MathNames.NUMBER_PROPERTY, { PROPERTY: 'PRIME' });
        const num = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '7' });
        tester.connectValueInput(block, 'NUMBER_TO_CHECK', num);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toMatch(/mathIsPrime\d*\(7\)/);
        const workspaceCode = tester.generateWorkspaceCode();
        expect(workspaceCode).toContain('bool mathIsPrime');
    });

    it('generates math_number_property (DIVISIBLE_BY)', () => {
        const block = tester.createBlockWithFields(MathNames.NUMBER_PROPERTY, { PROPERTY: 'DIVISIBLE_BY' });
        const num = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '10' });
        const divisor = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '5' });
        tester.connectValueInput(block, 'NUMBER_TO_CHECK', num);
        tester.connectValueInput(block, 'DIVISOR', divisor);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('10 % 5 == 0');
    });

    it('generates math_change', () => {
        const workspace = tester.workspace;
        const variable = workspace.getVariableMap().createVariable('myVar');
        
        const block = tester.createBlock(MathNames.CHANGE);
        block.setFieldValue(variable.getId(), 'VAR');
        
        const delta = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '1' });
        tester.connectValueInput(block, 'DELTA', delta);

        const code = tester.generateBlockCode(block) as string;
        expect(code).toBe('myVar += 1;\n');
    });

    it('generates math_round (ROUNDUP)', () => {
        const block = tester.createBlockWithFields(MathNames.ROUND, { OP: 'ROUNDUP' });
        const num = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '3.14' });
        tester.connectValueInput(block, 'NUM', num);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('int(3.14 + 0.5)');
    });

    it('generates math_modulo', () => {
        const block = tester.createBlock(MathNames.MODULO);
        const dividend = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '10' });
        const divisor = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '3' });
        tester.connectValueInput(block, 'DIVIDEND', dividend);
        tester.connectValueInput(block, 'DIVISOR', divisor);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('10 % 3');
    });

    it('generates math_constrain', () => {
        const block = tester.createBlock(MathNames.CONSTRAIN);
        const value = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '50' });
        const low = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '1' });
        const high = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '100' });
        
        tester.connectValueInput(block, 'VALUE', value);
        tester.connectValueInput(block, 'LOW', low);
        tester.connectValueInput(block, 'HIGH', high);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('constrain(50, 1, 100)');
    });

    it('generates math_random_int', () => {
        const block = tester.createBlock(MathNames.RANDOM_INT);
        const from = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '1' });
        const to = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '10' });
        
        tester.connectValueInput(block, 'FROM', from);
        tester.connectValueInput(block, 'TO', to);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('random(1, 10 + 1)');
    });

    it('generates math_random_float', () => {
        const block = tester.createBlock(MathNames.RANDOM_FLOAT);
        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('random(2^32 - 1) / float(2^32 - 1)');
    });

    it('generates math_atan2', () => {
        const block = tester.createBlock(MathNames.ATAN2);
        const y = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '10' });
        const x = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '20' });
        
        tester.connectValueInput(block, 'Y', y);
        tester.connectValueInput(block, 'X', x);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('atan2(10, 20)');
    });

    it('generates math_on_list (SUM)', () => {
        const block = tester.createBlockWithFields(MathNames.ON_LIST, { OP: 'SUM' });
        const listVar = tester.workspace.getVariableMap().createVariable('myList', 'Array');
        const listBlock = tester.createBlock(VariablesNames.GET);
        listBlock.setFieldValue(listVar.getId(), 'VAR');
        tester.connectValueInput(block, 'LIST', listBlock);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toMatch(/\w+\(myList\)/);
        expect(code).toMatch(/sum/i);
        const workspaceCode = tester.generateWorkspaceCode();
        expect(workspaceCode).toContain('template <typename T, size_t N>');
        expect(workspaceCode).toMatch(/(const\s+)?T\s*\(&\w+\)\[N\]/);
        expect(workspaceCode).not.toContain('SimpleList.h');
        expect(tester.generator._includes['simpleList']).toBeUndefined();
    });

    it('generates math_on_list (MIN)', () => {
        const block = tester.createBlockWithFields(MathNames.ON_LIST, { OP: 'MIN' });
        const listVar = tester.workspace.getVariableMap().createVariable('myList', 'Array');
        const listBlock = tester.createBlock(VariablesNames.GET);
        listBlock.setFieldValue(listVar.getId(), 'VAR');
        tester.connectValueInput(block, 'LIST', listBlock);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toMatch(/\w+\(myList\)/);
        expect(code).toMatch(/min/i);
        const workspaceCode = tester.generateWorkspaceCode();
        expect(workspaceCode).toContain('template <typename T, size_t N>');
        expect(workspaceCode).toMatch(/(const\s+)?T\s*\(&\w+\)\[N\]/);
        expect(workspaceCode).not.toContain('SimpleList.h');
        expect(tester.generator._includes['simpleList']).toBeUndefined();
    });

    it('generates math_on_list (MAX)', () => {
        const block = tester.createBlockWithFields(MathNames.ON_LIST, { OP: 'MAX' });
        const listVar = tester.workspace.getVariableMap().createVariable('myList', 'Array');
        const listBlock = tester.createBlock(VariablesNames.GET);
        listBlock.setFieldValue(listVar.getId(), 'VAR');
        tester.connectValueInput(block, 'LIST', listBlock);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toMatch(/\w+\(myList\)/);
        expect(code).toMatch(/max/i);
        const workspaceCode = tester.generateWorkspaceCode();
        expect(workspaceCode).toContain('template <typename T, size_t N>');
        expect(workspaceCode).toMatch(/(const\s+)?T\s*\(&\w+\)\[N\]/);
        expect(workspaceCode).not.toContain('SimpleList.h');
        expect(tester.generator._includes['simpleList']).toBeUndefined();
    });

    it('generates math_on_list (AVERAGE)', () => {
        const block = tester.createBlockWithFields(MathNames.ON_LIST, { OP: 'AVERAGE' });
        const listVar = tester.workspace.getVariableMap().createVariable('myList', 'Array');
        const listBlock = tester.createBlock(VariablesNames.GET);
        listBlock.setFieldValue(listVar.getId(), 'VAR');
        tester.connectValueInput(block, 'LIST', listBlock);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toMatch(/\w+\(myList\)/);
        expect(code).toMatch(/avg|average|mean/i);
        const workspaceCode = tester.generateWorkspaceCode();
        expect(workspaceCode).toContain('template <typename T, size_t N>');
        expect(workspaceCode).toMatch(/(const\s+)?T\s*\(&\w+\)\[N\]/);
        expect(workspaceCode).not.toContain('SimpleList.h');
        expect(tester.generator._includes['simpleList']).toBeUndefined();
    });

    it('generates math_on_list (MEDIAN)', () => {
        const block = tester.createBlockWithFields(MathNames.ON_LIST, { OP: 'MEDIAN' });
        const listVar = tester.workspace.getVariableMap().createVariable('myList', 'Array');
        const listBlock = tester.createBlock(VariablesNames.GET);
        listBlock.setFieldValue(listVar.getId(), 'VAR');
        tester.connectValueInput(block, 'LIST', listBlock);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toMatch(/\w+\(myList\)/);
        expect(code).toMatch(/median/i);
        const workspaceCode = tester.generateWorkspaceCode();
        expect(workspaceCode).toContain('template <typename T, size_t N>');
        expect(workspaceCode).toMatch(/(const\s+)?T\s*\(&\w+\)\[N\]/);
        expect(workspaceCode).not.toContain('SimpleList.h');
        expect(tester.generator._includes['simpleList']).toBeUndefined();
    });

    it('generates math_on_list (MODE)', () => {
        const block = tester.createBlockWithFields(MathNames.ON_LIST, { OP: 'MODE' });
        const listVar = tester.workspace.getVariableMap().createVariable('myList', 'Array');
        const listBlock = tester.createBlock(VariablesNames.GET);
        listBlock.setFieldValue(listVar.getId(), 'VAR');
        tester.connectValueInput(block, 'LIST', listBlock);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toMatch(/\w+\(myList\)/);
        expect(code).toMatch(/mode/i);
        const workspaceCode = tester.generateWorkspaceCode();
        expect(workspaceCode).toContain('template <typename T, size_t N>');
        expect(workspaceCode).toMatch(/(const\s+)?T\s*\(&\w+\)\[N\]/);
        expect(workspaceCode).not.toContain('SimpleList.h');
        expect(tester.generator._includes['simpleList']).toBeUndefined();
    });

    it('generates math_on_list (STD_DEV)', () => {
        const block = tester.createBlockWithFields(MathNames.ON_LIST, { OP: 'STD_DEV' });
        const listVar = tester.workspace.getVariableMap().createVariable('myList', 'Array');
        const listBlock = tester.createBlock(VariablesNames.GET);
        listBlock.setFieldValue(listVar.getId(), 'VAR');
        tester.connectValueInput(block, 'LIST', listBlock);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toMatch(/\w+\(myList\)/);
        expect(code).toMatch(/stddev|standarddeviation|std_dev/i);
        const workspaceCode = tester.generateWorkspaceCode();
        expect(workspaceCode).toContain('template <typename T, size_t N>');
        expect(workspaceCode).toMatch(/(const\s+)?T\s*\(&\w+\)\[N\]/);
        expect(workspaceCode).not.toContain('SimpleList.h');
        expect(tester.generator._includes['simpleList']).toBeUndefined();
    });

    it('generates math_on_list (RANDOM)', () => {
        const block = tester.createBlockWithFields(MathNames.ON_LIST, { OP: 'RANDOM' });
        const listVar = tester.workspace.getVariableMap().createVariable('myList', 'Array');
        const listBlock = tester.createBlock(VariablesNames.GET);
        listBlock.setFieldValue(listVar.getId(), 'VAR');
        tester.connectValueInput(block, 'LIST', listBlock);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toContain('myList');
        const workspaceCode = tester.generateWorkspaceCode();
        expect(workspaceCode).toContain('template <typename T, size_t N>');
        expect(workspaceCode).toMatch(/(const\s+)?T\s*\(&\w+\)\[N\]/);
        expect(workspaceCode).not.toContain('SimpleList.h');
        expect(tester.generator._includes['simpleList']).toBeUndefined();
    });
});
