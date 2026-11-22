import { Order } from '@ardublocks/extensions/generators/builtin';
import { createExtensionTester, type ExtensionTester } from '@tests/shared/extension-tester';
import * as Blockly from 'blockly';
import listsExtension from '@/extensions/builtin/lists';
import { ListsNames } from '@/extensions/builtin/lists/names';

describe('Lists Extension', () => {
    let tester: ExtensionTester;

    beforeEach(async () => {
        tester = createExtensionTester();
        await tester.activateExtension(listsExtension, 'lists');

        Blockly.defineBlocksWithJsonArray([
            {
                type: 'test_value',
                message0: 'test value %1',
                args0: [{ type: 'field_input', name: 'VAL', text: '0' }],
                output: null,
                colour: 160
            }
        ]);
        tester.generator.forBlock.test_value = (block: Blockly.Block) => [block.getFieldValue('VAL'), Order.ATOMIC];
    });

    afterEach(async () => {
        await tester.deactivateExtension('lists');
        tester.dispose();
        delete Blockly.Blocks.test_value;
    });

    it('lists_create_with should create a list with elements', () => {
        const block = tester.createBlock(ListsNames.CREATE_WITH);
        // It's a mutator block, simulate having 3 items
        tester.applyExtraState(block, { itemCount: 3 });
        // The block model might need manual item count for generator since we don't have full UI
        (block as unknown as { itemCount_?: number }).itemCount_ = 3;

        const val0 = tester.createBlockWithFields('test_value', { VAL: '1' });
        const val1 = tester.createBlockWithFields('test_value', { VAL: '2' });
        const val2 = tester.createBlockWithFields('test_value', { VAL: '3' });

        tester.connectValueInput(block, 'ADD0', val0);
        tester.connectValueInput(block, 'ADD1', val1);
        tester.connectValueInput(block, 'ADD2', val2);

        const [code] = tester.generateBlockCode(block);
        expect(code).toBe('{1, 2, 3}');
    });

    it('lists_repeat should create a repeated list', () => {
        const block = tester.createBlock(ListsNames.REPEAT);
        const item = tester.createBlockWithFields('test_value', { VAL: '9' });
        const num = tester.createBlockWithFields('test_value', { VAL: '3' });

        tester.connectValueInput(block, 'ITEM', item);
        tester.connectValueInput(block, 'NUM', num);

        const [code] = tester.generateBlockCode(block);
        expect(code).toBe('{9, 9, 9}');
    });

    it('lists_reverse should reverse a list', () => {
        const block = tester.createBlock(ListsNames.REVERSE);
        const list = tester.createBlockWithFields('test_value', { VAL: 'myList' });

        tester.connectValueInput(block, 'LIST', list);

        const [code] = tester.generateBlockCode(block);
        expect(code).toBe('reverseArray(myList)');
        expect(tester.generator._customFunctions.reverseList).toBeDefined();
        expect(tester.generator._customFunctions.reverseList).toContain('reverseArray');
    });

    it('lists_isEmpty should check if a list is empty', () => {
        const block = tester.createBlock(ListsNames.IS_EMPTY);
        const list = tester.createBlockWithFields('test_value', { VAL: 'myList' });
        tester.connectValueInput(block, 'VALUE', list);

        const [code] = tester.generateBlockCode(block);
        expect(code).toBe('isArrayEmpty(myList)');
        expect(tester.generator._customFunctions.isArrayEmpty).toBeDefined();
    });

    it('lists_length should return the length of a list', () => {
        const block = tester.createBlock(ListsNames.LENGTH);
        const list = tester.createBlockWithFields('test_value', { VAL: 'myList' });
        tester.connectValueInput(block, 'VALUE', list);

        const [code] = tester.generateBlockCode(block);
        expect(code).toBe('sizeof(myList) / sizeof(myList[0])');
    });

    it('lists_indexOf should find first and last index', () => {
        const blockFirst = tester.createBlockWithFields(ListsNames.INDEX_OF, { END: 'FIRST' });
        const listFirst = tester.createBlockWithFields('test_value', { VAL: 'myList' });
        const itemFirst = tester.createBlockWithFields('test_value', { VAL: '5' });
        tester.connectValueInput(blockFirst, 'VALUE', listFirst);
        tester.connectValueInput(blockFirst, 'FIND', itemFirst);

        const [codeFirst] = tester.generateBlockCode(blockFirst);
        expect(codeFirst).toBe('findFirstIndex(myList, 5)');
        expect(tester.generator._customFunctions.findFirstIndex).toBeDefined();

        const blockLast = tester.createBlockWithFields(ListsNames.INDEX_OF, { END: 'LAST' });
        const listLast = tester.createBlockWithFields('test_value', { VAL: 'myList' });
        const itemLast = tester.createBlockWithFields('test_value', { VAL: '5' });
        tester.connectValueInput(blockLast, 'VALUE', listLast);
        tester.connectValueInput(blockLast, 'FIND', itemLast);

        const [codeLast] = tester.generateBlockCode(blockLast);
        expect(codeLast).toBe('findLastIndex(myList, 5)');
        expect(tester.generator._customFunctions.findLastIndex).toBeDefined();
    });

    it('lists_getIndex GET FIRST', () => {
        const block = tester.createBlockWithFields(ListsNames.GET_INDEX, { MODE: 'GET', WHERE: 'FIRST' });
        const list = tester.createBlockWithFields('test_value', { VAL: 'myList' });
        tester.connectValueInput(block, 'VALUE', list);

        const [code] = tester.generateBlockCode(block);
        expect(code).toBe('myList[0]');
    });

    it('lists_getIndex combinations for FIRST, LAST, FROM_START, FROM_END, and RANDOM', () => {
        const list = () => tester.createBlockWithFields('test_value', { VAL: 'myList' });
        const at = () => tester.createBlockWithFields('test_value', { VAL: '2' });

        // FIRST + GET_REMOVE
        const b1 = tester.createBlockWithFields(ListsNames.GET_INDEX, { MODE: 'GET_REMOVE', WHERE: 'FIRST' });
        tester.connectValueInput(b1, 'VALUE', list());
        expect(tester.generateBlockCode(b1)[0]).toBe('popFirst(myList)');
        expect(tester.generator._customFunctions.popFirst).toBeDefined();

        // FIRST + REMOVE
        const b2 = tester.createBlockWithFields(ListsNames.GET_INDEX, { MODE: 'REMOVE', WHERE: 'FIRST' });
        tester.connectValueInput(b2, 'VALUE', list());
        expect(tester.generateBlockCode(b2)).toBe('removeFirst(myList);\n');
        expect(tester.generator._customFunctions.removeFirst).toBeDefined();

        // LAST + GET
        const b3 = tester.createBlockWithFields(ListsNames.GET_INDEX, { MODE: 'GET', WHERE: 'LAST' });
        tester.connectValueInput(b3, 'VALUE', list());
        expect(tester.generateBlockCode(b3)[0]).toBe('myList[sizeof(myList) / sizeof(myList[0]) - 1]');

        // LAST + GET_REMOVE
        const b4 = tester.createBlockWithFields(ListsNames.GET_INDEX, { MODE: 'GET_REMOVE', WHERE: 'LAST' });
        tester.connectValueInput(b4, 'VALUE', list());
        expect(tester.generateBlockCode(b4)[0]).toBe('popLast(myList)');
        expect(tester.generator._customFunctions.popLast).toBeDefined();

        // LAST + REMOVE
        const b5 = tester.createBlockWithFields(ListsNames.GET_INDEX, { MODE: 'REMOVE', WHERE: 'LAST' });
        tester.connectValueInput(b5, 'VALUE', list());
        expect(tester.generateBlockCode(b5)).toBe('removeLast(myList);\n');
        expect(tester.generator._customFunctions.removeLast).toBeDefined();

        // FROM_START + GET
        const b6 = tester.createBlockWithFields(ListsNames.GET_INDEX, { MODE: 'GET', WHERE: 'FROM_START' });
        tester.connectValueInput(b6, 'VALUE', list());
        tester.connectValueInput(b6, 'AT', at());
        expect(tester.generateBlockCode(b6)[0]).toBe('myList[2]');

        // FROM_START + GET_REMOVE
        const b7 = tester.createBlockWithFields(ListsNames.GET_INDEX, { MODE: 'GET_REMOVE', WHERE: 'FROM_START' });
        tester.connectValueInput(b7, 'VALUE', list());
        tester.connectValueInput(b7, 'AT', at());
        expect(tester.generateBlockCode(b7)[0]).toBe('popAt(myList, 2)');
        expect(tester.generator._customFunctions.popAt).toBeDefined();

        // FROM_END + GET
        const b8 = tester.createBlockWithFields(ListsNames.GET_INDEX, { MODE: 'GET', WHERE: 'FROM_END' });
        tester.connectValueInput(b8, 'VALUE', list());
        tester.connectValueInput(b8, 'AT', at());
        expect(tester.generateBlockCode(b8)[0]).toBe('myList[sizeof(myList) / sizeof(myList[0]) - 1 - 2]');

        // FROM_END + GET_REMOVE
        const b9 = tester.createBlockWithFields(ListsNames.GET_INDEX, { MODE: 'GET_REMOVE', WHERE: 'FROM_END' });
        tester.connectValueInput(b9, 'VALUE', list());
        tester.connectValueInput(b9, 'AT', at());
        expect(tester.generateBlockCode(b9)[0]).toBe('popFromEnd(myList, 2)');
        expect(tester.generator._customFunctions.popFromEnd).toBeDefined();

        // FROM_END + REMOVE
        const b10 = tester.createBlockWithFields(ListsNames.GET_INDEX, { MODE: 'REMOVE', WHERE: 'FROM_END' });
        tester.connectValueInput(b10, 'VALUE', list());
        tester.connectValueInput(b10, 'AT', at());
        expect(tester.generateBlockCode(b10)).toBe('removeFromEnd(myList, 2);\n');
        expect(tester.generator._customFunctions.removeFromEnd).toBeDefined();

        // RANDOM + GET
        const b11 = tester.createBlockWithFields(ListsNames.GET_INDEX, { MODE: 'GET', WHERE: 'RANDOM' });
        tester.connectValueInput(b11, 'VALUE', list());
        expect(tester.generateBlockCode(b11)[0]).toBe('myList[getRandomItem(myList, false)]');

        // RANDOM + GET_REMOVE
        const b12 = tester.createBlockWithFields(ListsNames.GET_INDEX, { MODE: 'GET_REMOVE', WHERE: 'RANDOM' });
        tester.connectValueInput(b12, 'VALUE', list());
        expect(tester.generateBlockCode(b12)[0]).toBe('myList[getRandomItem(myList, true)]');

        // RANDOM + REMOVE
        const b13 = tester.createBlockWithFields(ListsNames.GET_INDEX, { MODE: 'REMOVE', WHERE: 'RANDOM' });
        tester.connectValueInput(b13, 'VALUE', list());
        expect(tester.generateBlockCode(b13)).toBe('myList[getRandomItem(myList, true)];\n');

        // Invalid combination throws
        const bInvalid = tester.createBlock(ListsNames.GET_INDEX);
        vi.spyOn(bInvalid, 'getFieldValue').mockReturnValue('UNKNOWN');
        expect(() => tester.generateBlockCode(bInvalid)).toThrow('Unhandled combination of mode and where');
    });

    it('lists_getIndex REMOVE FROM_START', () => {
        const block = tester.createBlockWithFields(ListsNames.GET_INDEX, { MODE: 'REMOVE', WHERE: 'FROM_START' });
        const list = tester.createBlockWithFields('test_value', { VAL: 'myList' });
        const at = tester.createBlockWithFields('test_value', { VAL: '2' });
        tester.connectValueInput(block, 'VALUE', list);
        tester.connectValueInput(block, 'AT', at);

        const code = tester.generateBlockCode(block);
        // It returns a string not an array if it's REMOVE
        expect(code).toBe('removeAt(myList, 2);\n');
        expect(tester.generator._customFunctions.removeAt).toBeDefined();
    });

    it('lists_setIndex combinations for FIRST, LAST, and invalid modes', () => {
        const list = () => tester.createBlockWithFields('test_value', { VAL: 'myList' });
        const to = () => tester.createBlockWithFields('test_value', { VAL: '99' });

        // FIRST + SET
        const b1 = tester.createBlockWithFields(ListsNames.SET_INDEX, { MODE: 'SET', WHERE: 'FIRST' });
        tester.connectValueInput(b1, 'LIST', list());
        tester.connectValueInput(b1, 'TO', to());
        expect(tester.generateBlockCode(b1)).toBe('myList[0] = 99;\n');

        // FIRST + INSERT
        const b2 = tester.createBlockWithFields(ListsNames.SET_INDEX, { MODE: 'INSERT', WHERE: 'FIRST' });
        tester.connectValueInput(b2, 'LIST', list());
        tester.connectValueInput(b2, 'TO', to());
        expect(tester.generateBlockCode(b2)).toBe('insertAtBeginning(myList, 99);\n');
        expect(tester.generator._customFunctions.insertAtBeginning).toBeDefined();

        // LAST + INSERT
        const b3 = tester.createBlockWithFields(ListsNames.SET_INDEX, { MODE: 'INSERT', WHERE: 'LAST' });
        tester.connectValueInput(b3, 'LIST', list());
        tester.connectValueInput(b3, 'TO', to());
        expect(tester.generateBlockCode(b3)).toBe('insertAtEnd(myList, 99);\n');
        expect(tester.generator._customFunctions.insertAtEnd).toBeDefined();

        // Invalid combination throws
        const bInvalid = tester.createBlock(ListsNames.SET_INDEX);
        vi.spyOn(bInvalid, 'getFieldValue').mockReturnValue('UNKNOWN');
        expect(() => tester.generateBlockCode(bInvalid)).toThrow('Unhandled combination of mode and where');
    });

    it('lists_setIndex SET LAST', () => {
        const block = tester.createBlockWithFields(ListsNames.SET_INDEX, { MODE: 'SET', WHERE: 'LAST' });
        const list = tester.createBlockWithFields('test_value', { VAL: 'myList' });
        const to = tester.createBlockWithFields('test_value', { VAL: '99' });
        tester.connectValueInput(block, 'LIST', list);
        tester.connectValueInput(block, 'TO', to);

        const code = tester.generateBlockCode(block);
        expect(code).toBe('myList[sizeof(myList) / sizeof(myList[0]) - 1] = 99;\n');
    });

    it('should not generate code for disabled blocks', () => {
        const block = tester.createBlockWithFields(ListsNames.GET_INDEX, { MODE: 'GET', WHERE: 'FROM_START' });
        block.setDisabledReason(true, 'disabled');
        const code = tester.generateBlockCode(block);
        expect(code).toBe('');
    });
});
