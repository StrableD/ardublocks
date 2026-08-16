import type { ArduinoGenerator } from '@/features/extensions/generators/builtin/arduino';
import { Order } from '@/features/extensions/generators/builtin/arduino';
import { LoopsNames } from './names';
import type { Block } from 'blockly';


// DISCUSSION: Should the edge case of a empty brach code be prefixed or not?
const controlsRepeatExt = function (block: Block, generator: ArduinoGenerator) {
    const times = generator.valueToCode(block, 'TIMES', Order.NONE);
    const branch = generator.statementToCode(block, 'DO');
    const code = `for (int count = 0; count < int(${times}); count++) {\n${generator.prefixLines(branch, generator.INDENT)}}\n`;
    return code;
};

const controlsRepeat = function (block: Block, generator: ArduinoGenerator) {
    const times = block.getFieldValue('TIMES');
    const branch = generator.statementToCode(block, 'DO');
    const code = `for (int count = 0; count < ${times}; count++) {\n${generator.prefixLines(branch, generator.INDENT)}}\n`;
    return code;
};

const controlsWhileUntil = function (block: Block, generator: ArduinoGenerator) {
    const mode = block.getFieldValue('MODE');
    const template = mode === 'UNTIL' ? 'do {\n%1} while (%2);\n' : 'while (%2) {\n%1}\n';
    const condition = generator.valueToCode(block, 'BOOL', Order.NONE) || 'false';
    const branch = generator.statementToCode(block, 'DO');
    const code = template.replace('%1', generator.prefixLines(branch, generator.INDENT)).replace('%2', condition);
    return code;
};

const controlsFor = function (block: Block, generator: ArduinoGenerator) {
    const variableId = block.getFieldValue('VAR');
    const variable = generator.getVariableName(variableId);
    
    // Retrieve the inferred variable type
    const varModel = block.workspace.getVariableMap().getVariableById(variableId);
    let varType = 'int';
    if (varModel && (varModel as any).arduinoType) {
        varType = (varModel as any).arduinoType;
    } else if (varModel && (varModel as any).getType?.()) {
        varType = (varModel as any).getType();
    }
    
    const from = generator.valueToCode(block, 'FROM', Order.NONE);
    const to = generator.valueToCode(block, 'TO', Order.NONE);
    const by = generator.valueToCode(block, 'BY', Order.NONE);
    const branch = generator.statementToCode(block, 'DO');
    const code = `for (${varType} ${variable} = ${from}; ${variable} <= ${to}; ${variable} += ${by}) {\n${generator.prefixLines(branch, generator.INDENT)}}\n`;
    return code;
};

const controlsForEach = function (block: Block, generator: ArduinoGenerator) {
    const variableId = block.getFieldValue('VAR');
    const variable = generator.getVariableName(variableId);
    
    // Retrieve the inferred variable type
    const varModel = block.workspace.getVariableMap().getVariableById(variableId);
    let varType = 'int';
    if (varModel && (varModel as any).arduinoType) {
        varType = (varModel as any).arduinoType;
    } else if (varModel && (varModel as any).getType?.()) {
        varType = (varModel as any).getType();
    }

    const list = generator.valueToCode(block, 'LIST', Order.NONE);
    const branch = generator.statementToCode(block, 'DO');
    const itemVar = generator.nameDB_ ? generator.nameDB_.getDistinctName('item', 'VARIABLE') : '_item';
    generator._definitions['initializer_list'] = `#if defined(__AVR__)
#include <stddef.h>
namespace std {
  template<class E>
  class initializer_list {
    const E* _M_array;
    size_t _M_len;
  public:
    initializer_list(const E* __a, size_t __l) : _M_array(__a), _M_len(__l) {}
    initializer_list() : _M_array(0), _M_len(0) {}
    size_t size() const { return _M_len; }
    const E* begin() const { return _M_array; }
    const E* end() const { return _M_array + _M_len; }
  };
}
#else
#include <initializer_list>
#endif`;
    const code = `for (auto ${itemVar} : ${list}) {\n${generator.INDENT}${varType} ${variable} = ${itemVar};\n${generator.prefixLines(branch, generator.INDENT)}}\n`;
    return code;
};

const controlsFlowStatements = function (block: Block, _generator: ArduinoGenerator) {
    const flow = block.getFieldValue('FLOW');
    return flow === 'BREAK' ? 'break;\n' : 'continue;\n';
};

export const loops = {
    [LoopsNames.REPEAT_EXT]: controlsRepeatExt,
    [LoopsNames.REPEAT]: controlsRepeat,
    [LoopsNames.WHILE_UNTIL]: controlsWhileUntil,
    [LoopsNames.FOR]: controlsFor,
    [LoopsNames.FOR_EACH]: controlsForEach,
    [LoopsNames.FLOW_STATEMENTS]: controlsFlowStatements
};
