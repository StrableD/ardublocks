import { blocks as logicBlocks } from '@/extensions/builtin/logic';
import { blocks as listsBlocks } from '@/extensions/builtin/lists';
import { blocks as loopsBlocks } from '@/extensions/builtin/loops';
import { blocks as mathBlocks } from '@/extensions/builtin/math';
import { blocks as textBlocks } from '@/extensions/builtin/text';
import { blocks as variablesBlocks } from '@/extensions/builtin/variables';

describe('builtin extension modules', () => {
    it('do not re-export stock Blockly block definitions as extension blocks', () => {
        expect(loopsBlocks).toEqual({});
        expect(mathBlocks).toEqual({});
        expect(variablesBlocks).toEqual({});
        expect(listsBlocks).toEqual({});
        expect(textBlocks).toEqual({});
        expect(logicBlocks).toEqual({});
    });
});