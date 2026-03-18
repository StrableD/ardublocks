import * as Blockly from 'blockly/core';
import { Generators } from '@/frontend/blocks';
import { Names } from '@/frontend/blocks/names'

/*
TODO: Write SimpleList header file that can be included in the Arduino program.
The SimpleList library should implement at least the following methods:
- create an empty list
- Add an item to the list (=> can be used for creating a list with repeated values)
- Remove an item from the list
- Get an item from the list by index
- Size of the list (=> isEmpty can be derived from this)
- Reverse the list
- Find the max/min value in the list
- Sort the list
- Iterate over the list
Maybe a list math library can also be implemented with functions like sum, average, median,  etc. for the list.
*/

const listsCreateEmpty = function (_block: Blockly.Block, _generator: typeof Generators.Arduino) {
    // TODO: Implement
};

const listsRepeat = function (_block: Blockly.Block, _generator: typeof Generators.Arduino) {
    // TODO: Implement
};

const listsReverse = function (_block: Blockly.Block, _generator: typeof Generators.Arduino) {
    // TODO: Implement
};

const listsIsEmpty = function (_block: Blockly.Block, _generator: typeof Generators.Arduino) {
    // TODO: Implement
};

const listsLength = function (_block: Blockly.Block, _generator: typeof Generators.Arduino) {
    // TODO: Implement
};

export const lists = {
    [Names.Common.Lists.CREATE_EMPTY_LIST]: listsCreateEmpty,
    [Names.Common.Lists.REPEAT]: listsRepeat,
    [Names.Common.Lists.REVERSE]: listsReverse,
    [Names.Common.Lists.IS_EMPTY]: listsIsEmpty,
    [Names.Common.Lists.LENGTH]: listsLength
};
