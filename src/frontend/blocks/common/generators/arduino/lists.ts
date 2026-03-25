import * as Blockly from 'blockly/core';
import { GeneratorOrder, Generators } from '@/frontend/blocks';
import { Names } from '@/frontend/blocks/names';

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

type ListsBlock = Blockly.Block & {
    itemCount_: number;
};

const listsCreateWith = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const listsBlock = block as ListsBlock;
    const elements = new Array(listsBlock.itemCount_);
    for (let i = 0; i < listsBlock.itemCount_; i++) {
        elements[i] = generator.valueToCode(block, 'ADD' + i, GeneratorOrder.Arduino.NONE) || '';
    }
    const code = `{${elements.join(', ')}}`;
    return [code, GeneratorOrder.Arduino.ATOMIC];
};

const listsRepeat = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const element = generator.valueToCode(block, 'ITEM', GeneratorOrder.Arduino.NONE);
    const repeatCount = generator.valueToCode(block, 'NUM', GeneratorOrder.Arduino.NONE);

    const code = `{${element + ', '.repeat(parseInt(repeatCount) - 1) + element}}`;
    return [code, GeneratorOrder.Arduino.ATOMIC];
};

const listsReverse = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const list = generator.valueToCode(block, 'VALUE', GeneratorOrder.Arduino.NONE);
    generator._customFunctions['reverseList'] = `template <typename T, size_t N>
reverseArray(T (&arr)[N]) {
    for (int i = 0; i < N / 2; i++) {
        T temp = arr[i];
        arr[i] = arr[N - 1 - i];
        arr[N - 1 - i] = temp;
    }
}`;
    const code = `reverseArray(${list})`;
    return [code, GeneratorOrder.Arduino.NONE];
};

const listsIsEmpty = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const list = generator.valueToCode(block, 'VALUE', GeneratorOrder.Arduino.NONE);
    generator._customFunctions['isArrayEmpty'] = `template <typename T, size_t N>
bool isArrayEmpty(T (&arr)[N]) {
    return N == 0;
}`;
    const code = `isArrayEmpty(${list})`;
    return [code, GeneratorOrder.Arduino.NONE];
};

const listsLength = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const list = generator.valueToCode(block, 'VALUE', GeneratorOrder.Arduino.NONE);
    const code = `sizeof(${list}) / sizeof(${list}[0])`;
    return [code, GeneratorOrder.Arduino.MULTIPLICATIVE];
};

const listsIndexOf = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const operator = block.getFieldValue('END') === 'FIRST' ? 'findFirstIndex' : 'findLastIndex';
    const item = generator.valueToCode(block, 'FIND', GeneratorOrder.Arduino.NONE);
    const list = generator.valueToCode(block, 'VALUE', GeneratorOrder.Arduino.NONE);
    if (operator === 'findFirstIndex') {
        generator._customFunctions['findFirstIndex'] = `template <typename T, size_t N>
int findFirstIndex(T (&arr)[N], T value) {
    for (int i = 0; i < N; i++) {
        if (arr[i] == value) {
            return i;
        }
    }
    return -1; // not found
}`;
    } else {
        generator._customFunctions['findLastIndex'] = `template <typename T, size_t N>
int findLastIndex(T (&arr)[N], T value) {
    for (int i = N - 1; i >= 0; i--) {
        if (arr[i] == value) {
            return i;
        }
    }
    return -1; // not found
}`;
    }
    const code = `${operator}(${list}, ${item})`;
    return [code, GeneratorOrder.Arduino.NONE];
};

const listsGetIndex = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const mode = block.getFieldValue('MODE');
    const where = block.getFieldValue('WHERE');
    const list = generator.valueToCode(block, 'VALUE', GeneratorOrder.Arduino.NONE);

    switch (where) {
        case 'FIRST':
            if (mode === 'GET') {
                const code = `${list}[0]`;
                return [code, GeneratorOrder.Arduino.UNARY_POSTFIX];
            } else if (mode === 'GET_REMOVE') {
                generator._customFunctions['popFirst'] = `template <typename T, size_t N>
T popFirst(T (&arr)[N]) {
    if (N == 0) {
        throw std::out_of_range("Array is empty");
    }
    T first = arr[0];
    for (int i = 1; i < N; i++) {
        arr[i - 1] = arr[i];
    }
    return first;
}`;
                const code = `popFirst(${list})`;
                return [code, GeneratorOrder.Arduino.NONE];
            } else if (mode === 'REMOVE') {
                generator._customFunctions['removeFirst'] = `template <typename T, size_t N>
void removeFirst(T (&arr)[N]) {
    if (N == 0) {
        throw std::out_of_range("Array is empty");
    }
    for (int i = 1; i < N; i++) {
        arr[i - 1] = arr[i];
    }
}`;
                return `removeFirst(${list});\n`;
            }
            break;
        case 'LAST':
            if (mode === 'GET') {
                const code = `${list}[sizeof(${list}) / sizeof(${list}[0]) - 1]`;
                return [code, GeneratorOrder.Arduino.UNARY_POSTFIX];
            } else if (mode === 'GET_REMOVE') {
                generator._customFunctions['popLast'] = `template <typename T, size_t N>
T popLast(T (&arr)[N]) {
    if (N == 0) {
        throw std::out_of_range("Array is empty");
    }
    T last = arr[N - 1];
    return last;
}`;
                const code = `popLast(${list})`;
                return [code, GeneratorOrder.Arduino.NONE];
            } else if (mode === 'REMOVE') {
                generator._customFunctions['removeLast'] = `template <typename T, size_t N>
void removeLast(T (&arr)[N]) {
    if (N == 0) {
        throw std::out_of_range("Array is empty");
    }
}`;
                return `removeLast(${list});\n`;
            }
            break;
        case 'FROM_START': {
            const index = generator.valueToCode(block, 'AT', GeneratorOrder.Arduino.NONE);
            if (mode === 'GET') {
                const code = `${list}[${index}]`;
                return [code, GeneratorOrder.Arduino.UNARY_POSTFIX];
            } else if (mode === 'GET_REMOVE') {
                generator._customFunctions['popAt'] = `template <typename T, size_t N>
T popAt(T (&arr)[N], int index) {
    if (index < 0 || index >= N) {
        throw std::out_of_range("Index out of range");
    }
    T item = arr[index];
    for (int i = index + 1; i < N; i++) {
        arr[i - 1] = arr[i];
    }
    return item;
}`;
                const code = `popAt(${list}, ${index})`;
                return [code, GeneratorOrder.Arduino.NONE];
            } else if (mode === 'REMOVE') {
                generator._customFunctions['removeAt'] = `template <typename T, size_t N>
void removeAt(T (&arr)[N], int index) {
    if (index < 0 || index >= N) {
        throw std::out_of_range("Index out of range");
    }
    for (int i = index + 1; i < N; i++) {
        arr[i - 1] = arr[i];
    }
}`;
                return `removeAt(${list}, ${index});\n`;
            }
            break;
        }
        case 'FROM_END': {
            const reverseIndex = generator.valueToCode(block, 'AT', GeneratorOrder.Arduino.NONE);
            if (mode === 'GET') {
                const code = `${list}[sizeof(${list}) / sizeof(${list}[0]) - 1 - ${reverseIndex}]`;
                return [code, GeneratorOrder.Arduino.UNARY_POSTFIX];
            } else if (mode === 'GET_REMOVE') {
                generator._customFunctions['popFromEnd'] = `template <typename T, size_t N>
T popFromEnd(T (&arr)[N], int reverseIndex) {
    if (reverseIndex < 0 || reverseIndex >= N) {
        throw std::out_of_range("Index out of range");
    }
    int index = N - 1 - reverseIndex;
    T item = arr[index];
    for (int i = index + 1; i < N; i++) {
        arr[i - 1] = arr[i];
    }
    return item;
}`;
                const code = `popFromEnd(${list}, ${reverseIndex})`;
                return [code, GeneratorOrder.Arduino.NONE];
            } else if (mode === 'REMOVE') {
                generator._customFunctions['removeFromEnd'] = `template <typename T, size_t N>
void removeFromEnd(T (&arr)[N], int reverseIndex) {
    if (reverseIndex < 0 || reverseIndex >= N) {
        throw std::out_of_range("Index out of range");
    }
    int index = N - 1 - reverseIndex;
    for (int i = index + 1; i < N; i++) {
        arr[i - 1] = arr[i];
    }
}`;
                return `removeFromEnd(${list}, ${reverseIndex});\n`;
            }
            break;
        }
        case 'RANDOM': {
            generator._customFunctions['getRandomIndex'] = `template <typename T, size_t N>
T getRandomItem(T (&arr)[N], bool remove) {
    int index = random(0, N);
    if (remove) {
        T item = arr[index];
        for (int i = index + 1; i < N; i++) {
            arr[i - 1] = arr[i];
        }
        return item;
    } else {
        return arr[index];
    }
}`;
            const code = `${list}[getRandomItem(${list}, ${mode !== 'GET' ? 'true' : 'false'})]`;
            if (mode === 'GET' || mode === 'GET_REMOVE') {
                return [code, GeneratorOrder.Arduino.NONE];
            } else if (mode === 'REMOVE') {
                return code + ";\n";
            }   
            break;
        }
    }
    throw new Error('Unhandled combination of mode and where in lists_getIndex generator');
};

const listsSetIndex = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const list = generator.valueToCode(block, 'LIST', GeneratorOrder.Arduino.NONE);
    const mode = block.getFieldValue('MODE');
    const where = block.getFieldValue('WHERE');
    const value = generator.valueToCode(block, 'TO', GeneratorOrder.Arduino.NONE);

    switch (where) {
        case 'FIRST':
            if (mode === 'SET') {
                const code = `${list}[0] = ${value}`;
                return code + ";\n";
            } else if (mode === 'INSERT') {
                generator._customFunctions['insertAtBeginning'] = `template <typename T, size_t N>
void insertAtBeginning(T (&arr)[N], T value) {
    for (int i = N - 1; i > 0; i--) {
        arr[i] = arr[i - 1];
    }
    arr[0] = value;
}`;
                return `insertAtBeginning(${list}, ${value});\n`;
            }
            break;
        case 'LAST':
            if (mode === 'SET') {
                const code = `${list}[sizeof(${list}) / sizeof(${list}[0]) - 1] = ${value}`;
                return code + ";\n";
            } else if (mode === 'INSERT') {
                generator._customFunctions['insertAtEnd'] = `template <typename T, size_t N>
void insertAtEnd(T (&arr)[N], T value) {
    arr[N] = value;
}`;
                return `insertAtEnd(${list}, ${value});\n`;
            }
            break;
        }
};

// DISCUSSION: Are these blocks/functions useful enough to be included? (see comment in lists toolbox)
// const listsSplit = function (block: Blockly.Block, generator: typeof Generators.Arduino) {};

// const listsSort = function (block: Blockly.Block, generator: typeof Generators.Arduino) {};

export const lists = {
    [Names.Common.Lists.CREATE_WITH]: listsCreateWith,
    [Names.Common.Lists.REPEAT]: listsRepeat,
    [Names.Common.Lists.REVERSE]: listsReverse,
    [Names.Common.Lists.IS_EMPTY]: listsIsEmpty,
    [Names.Common.Lists.LENGTH]: listsLength,
    [Names.Common.Lists.INDEX_OF]: listsIndexOf,
    [Names.Common.Lists.GET_INDEX]: listsGetIndex,
    [Names.Common.Lists.SET_INDEX]: listsSetIndex,
    // [Names.Common.Lists.SPLIT]: listsSplit,
    // [Names.Common.Lists.SORT]: listsSort
};
