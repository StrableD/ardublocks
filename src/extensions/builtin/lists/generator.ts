import type { ArduinoGenerator } from '@/features/extensions/generators/builtin/arduino';
import { Order } from '@/features/extensions/generators/builtin/arduino';
import { ListsNames } from './names';
import type { Block } from 'blockly';
import { BlockWithReturn } from '@/features';

type ListsBlock = Block & {
    itemCount_: number;
};

const listsCreateWith = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const listsBlock = block as ListsBlock;
    const elements = new Array(listsBlock.itemCount_);
    for (let i = 0; i < listsBlock.itemCount_; i++) {
        elements[i] = generator.valueToCode(block, 'ADD' + i, Order.NONE) || '';
    }
    const code = `{${elements.join(', ')}}`;
    return [code, Order.ATOMIC];
};

const listsRepeat = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const element = generator.valueToCode(block, 'ITEM', Order.NONE);
    const repeatCount = generator.valueToCode(block, 'NUM', Order.NONE);

    let count = parseInt(repeatCount);
    if (isNaN(count)) count = 1;
    const elements = new Array(count).fill(element);
    const code = `{${elements.join(', ')}}`;
    return [code, Order.ATOMIC];
};

const listsReverse = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const list = generator.valueToCode(block, 'LIST', Order.NONE);
    generator._customFunctions['reverseList'] = `template <typename T, size_t N>
reverseArray(T (&arr)[N]) {
    for (int i = 0; i < N / 2; i++) {
        T temp = arr[i];
        arr[i] = arr[N - 1 - i];
        arr[N - 1 - i] = temp;
    }
}`;
    const code = `reverseArray(${list})`;
    return [code, Order.NONE];
};

const listsIsEmpty = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const list = generator.valueToCode(block, 'VALUE', Order.NONE);
    generator._customFunctions['isArrayEmpty'] = `template <typename T, size_t N>
bool isArrayEmpty(T (&arr)[N]) {
    return N == 0;
}`;
    const code = `isArrayEmpty(${list})`;
    return [code, Order.NONE];
};

const listsLength = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const list = generator.valueToCode(block, 'VALUE', Order.NONE);
    const code = `sizeof(${list}) / sizeof(${list}[0])`;
    return [code, Order.MULTIPLICATIVE];
};

const listsIndexOf = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const operator = block.getFieldValue('END') === 'FIRST' ? 'findFirstIndex' : 'findLastIndex';
    const item = generator.valueToCode(block, 'FIND', Order.NONE);
    const list = generator.valueToCode(block, 'VALUE', Order.NONE);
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
    return [code, Order.NONE];
};

const listsGetIndex = function (block: Block, generator: ArduinoGenerator): string | BlockWithReturn {
    const mode = block.getFieldValue('MODE');
    const where = block.getFieldValue('WHERE');
    const list = generator.valueToCode(block, 'VALUE', Order.NONE);

    switch (where) {
        case 'FIRST':
            if (mode === 'GET') {
                const code = `${list}[0]`;
                return [code, Order.UNARY_POSTFIX];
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
                return [code, Order.NONE];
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
                return [code, Order.UNARY_POSTFIX];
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
                return [code, Order.NONE];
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
            const index = generator.valueToCode(block, 'AT', Order.NONE);
            if (mode === 'GET') {
                const code = `${list}[${index}]`;
                return [code, Order.UNARY_POSTFIX];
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
                return [code, Order.NONE];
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
            const reverseIndex = generator.valueToCode(block, 'AT', Order.NONE);
            if (mode === 'GET') {
                const code = `${list}[sizeof(${list}) / sizeof(${list}[0]) - 1 - ${reverseIndex}]`;
                return [code, Order.UNARY_POSTFIX];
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
                return [code, Order.NONE];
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
                return [code, Order.NONE];
            } else if (mode === 'REMOVE') {
                return code + ';\n';
            }
            break;
        }
    }
    throw new Error('Unhandled combination of mode and where in lists_getIndex generator');
};

const listsSetIndex = function (block: Block, generator: ArduinoGenerator) {
    const list = generator.valueToCode(block, 'LIST', Order.NONE);
    const mode = block.getFieldValue('MODE');
    const where = block.getFieldValue('WHERE');
    const value = generator.valueToCode(block, 'TO', Order.NONE);

    switch (where) {
        case 'FIRST':
            if (mode === 'SET') {
                const code = `${list}[0] = ${value}`;
                return code + ';\n';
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
                return code + ';\n';
            } else if (mode === 'INSERT') {
                generator._customFunctions['insertAtEnd'] = `template <typename T, size_t N>
void insertAtEnd(T (&arr)[N], T value) {
    arr[N] = value;
}`;
                return `insertAtEnd(${list}, ${value});\n`;
            }
            break;
    }
    throw new Error('Unhandled combination of mode and where in lists_setIndex generator');
};

// DISCUSSION: Are these blocks/functions useful enough to be included? (see comment in lists toolbox)
// const listsSplit = function (block: Blockly.Block, generator: ArduinoGenerator) {};

// const listsSort = function (block: Blockly.Block, generator: ArduinoGenerator) {};

export const lists = {
    [ListsNames.CREATE_WITH.toString()]: listsCreateWith,
    [ListsNames.REPEAT.toString()]: listsRepeat,
    [ListsNames.REVERSE.toString()]: listsReverse,
    [ListsNames.IS_EMPTY.toString()]: listsIsEmpty,
    [ListsNames.LENGTH.toString()]: listsLength,
    [ListsNames.INDEX_OF.toString()]: listsIndexOf,
    [ListsNames.GET_INDEX.toString()]: listsGetIndex,
    [ListsNames.SET_INDEX.toString()]: listsSetIndex
    // [ListsNames.SPLIT]: listsSplit,
    // [ListsNames.SORT]: listsSort
};
