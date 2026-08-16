import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createExtensionTester, ExtensionTester } from '../../../shared/extension-tester';
import textExtension from '../../../../src/extensions/builtin/text';
import mathExtension from '../../../../src/extensions/builtin/math';
import variablesExtension from '../../../../src/extensions/builtin/variables';
import { TextNames } from '../../../../src/extensions/builtin/text/names';
import { MathNames } from '../../../../src/extensions/builtin/math/names';

describe('Text Extension', () => {
    let tester: ExtensionTester;

    beforeEach(async () => {
        tester = createExtensionTester();
        await tester.activateExtension(textExtension, 'text');
        await tester.activateExtension(mathExtension, 'math');
        await tester.activateExtension(variablesExtension, 'variables');
    });

    afterEach(async () => {
        await tester.deactivateExtension('variables');
        await tester.deactivateExtension('math');
        await tester.deactivateExtension('text');
        tester.dispose();
    });

    it('generates text', () => {
        const block = tester.createBlockWithFields(TextNames.TEXT, { TEXT: 'hello world' });
        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('"hello world"');
    });

    it('generates text_join with 0 items', () => {
        const block = tester.createBlock(TextNames.JOIN);
        tester.applyExtraState(block, { itemCount: 0 });
        (block as any).itemCount_ = 0;

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('String("")');
    });

    it('generates text_join with 1 item', () => {
        const block = tester.createBlock(TextNames.JOIN);
        tester.applyExtraState(block, { itemCount: 1 });
        (block as any).itemCount_ = 1;

        const textBlock = tester.createBlockWithFields(TextNames.TEXT, { TEXT: 'hello' });
        tester.connectValueInput(block, 'ADD0', textBlock);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('String("hello")');
    });

    it('generates text_join with 2 items', () => {
        const block = tester.createBlock(TextNames.JOIN);
        tester.applyExtraState(block, { itemCount: 2 });
        (block as any).itemCount_ = 2;

        const text0 = tester.createBlockWithFields(TextNames.TEXT, { TEXT: 'hello' });
        const text1 = tester.createBlockWithFields(TextNames.TEXT, { TEXT: ' world' });
        tester.connectValueInput(block, 'ADD0', text0);
        tester.connectValueInput(block, 'ADD1', text1);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('String("hello") + String(" world")');
    });

    it('generates text_join with 3 items', () => {
        const block = tester.createBlock(TextNames.JOIN);
        tester.applyExtraState(block, { itemCount: 3 });
        (block as any).itemCount_ = 3;

        const text0 = tester.createBlockWithFields(TextNames.TEXT, { TEXT: 'hello' });
        const text1 = tester.createBlockWithFields(TextNames.TEXT, { TEXT: ' ' });
        const text2 = tester.createBlockWithFields(TextNames.TEXT, { TEXT: 'world' });
        tester.connectValueInput(block, 'ADD0', text0);
        tester.connectValueInput(block, 'ADD1', text1);
        tester.connectValueInput(block, 'ADD2', text2);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('String("hello") + String(" ") + String("world")');
    });

    it('generates text_append', () => {
        const workspace = tester.workspace;
        const variable = workspace.getVariableMap().createVariable('myStr', 'String');
        
        const block = tester.createBlock(TextNames.APPEND);
        block.setFieldValue(variable.getId(), 'VAR');
        
        const textBlock = tester.createBlockWithFields(TextNames.TEXT, { TEXT: ' world' });
        tester.connectValueInput(block, 'TEXT', textBlock);

        const code = tester.generateBlockCode(block) as string;
        expect(code).toBe('myStr += " world";\n');
    });

    it('generates text_length', () => {
        const block = tester.createBlock(TextNames.LENGTH);
        const textBlock = tester.createBlockWithFields(TextNames.TEXT, { TEXT: 'test' });
        tester.connectValueInput(block, 'VALUE', textBlock);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('"test".length()');
    });

    it('generates text_isEmpty', () => {
        const block = tester.createBlock(TextNames.IS_EMPTY);
        const textBlock = tester.createBlockWithFields(TextNames.TEXT, { TEXT: '' });
        tester.connectValueInput(block, 'VALUE', textBlock);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('("".length() == 0)');
    });

    it('generates text_indexOf (FIRST)', () => {
        const block = tester.createBlockWithFields(TextNames.INDEX_OF, { END: 'FIRST' });
        const textBlock = tester.createBlockWithFields(TextNames.TEXT, { TEXT: 'hello' });
        const findBlock = tester.createBlockWithFields(TextNames.TEXT, { TEXT: 'e' });
        tester.connectValueInput(block, 'VALUE', textBlock);
        tester.connectValueInput(block, 'FIND', findBlock);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('"hello".indexOf("e")');
    });

    it('generates text_indexOf (LAST)', () => {
        const block = tester.createBlockWithFields(TextNames.INDEX_OF, { END: 'LAST' });
        const textBlock = tester.createBlockWithFields(TextNames.TEXT, { TEXT: 'hello' });
        const findBlock = tester.createBlockWithFields(TextNames.TEXT, { TEXT: 'l' });
        tester.connectValueInput(block, 'VALUE', textBlock);
        tester.connectValueInput(block, 'FIND', findBlock);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('"hello".lastIndexOf("l")');
    });

    it('generates text_charAt (FIRST)', () => {
        const block = tester.createBlockWithFields(TextNames.CHAR_AT, { WHERE: 'FIRST' });
        const textBlock = tester.createBlockWithFields(TextNames.TEXT, { TEXT: 'hello' });
        tester.connectValueInput(block, 'VALUE', textBlock);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('"hello".charAt(0)');
    });

    it('generates text_charAt (LAST)', () => {
        const block = tester.createBlockWithFields(TextNames.CHAR_AT, { WHERE: 'LAST' });
        const textBlock = tester.createBlockWithFields(TextNames.TEXT, { TEXT: 'hello' });
        tester.connectValueInput(block, 'VALUE', textBlock);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('"hello".charAt("hello".length() - 1)');
    });

    it('generates text_charAt (FROM_START)', () => {
        const block = tester.createBlockWithFields(TextNames.CHAR_AT, { WHERE: 'FROM_START' });
        const textBlock = tester.createBlockWithFields(TextNames.TEXT, { TEXT: 'hello' });
        const atBlock = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '2' });
        tester.connectValueInput(block, 'VALUE', textBlock);
        tester.connectValueInput(block, 'AT', atBlock);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('"hello".charAt(2 - 1)');
    });

    it('generates text_charAt (FROM_END)', () => {
        const block = tester.createBlockWithFields(TextNames.CHAR_AT, { WHERE: 'FROM_END' });
        const textBlock = tester.createBlockWithFields(TextNames.TEXT, { TEXT: 'hello' });
        const atBlock = tester.createBlockWithFields(MathNames.NUMBER, { NUM: '2' });
        tester.connectValueInput(block, 'VALUE', textBlock);
        tester.connectValueInput(block, 'AT', atBlock);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('"hello".charAt("hello".length() - 2)');
    });

    it('generates text_charAt (RANDOM)', () => {
        const block = tester.createBlockWithFields(TextNames.CHAR_AT, { WHERE: 'RANDOM' });
        const textBlock = tester.createBlockWithFields(TextNames.TEXT, { TEXT: 'hello' });
        tester.connectValueInput(block, 'VALUE', textBlock);

        const [code] = tester.generateBlockCode(block) as [string, number];
        expect(code).toBe('"hello".charAt(random(0, "hello".length()))');
    });
});
