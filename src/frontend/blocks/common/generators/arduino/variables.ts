import * as Blockly from 'blockly/core';
import { ArduinoGenerator, Order } from '../../../generators/arduino';

const variablesGet = function (block: Blockly.Block, generator: ArduinoGenerator) {
    const variable = generator.getVariableName(block.getFieldValue('VAR'));
    return [variable, Order.ATOMIC];
};

/**
 * 
 * @param valueCode The code representing the value assigned to the variable
 * @returns The guessed type as a string
 * @internal
 */
export function guessTypeFromValue(valueCode: string): string {
    if (/^\d+$/.test(valueCode)) {
        return 'int';
    } else if (/^\d+\.\d+$/.test(valueCode)) {
        return 'float'; // DISCUSSION: Should this be double?
    } else if (/^'.*'$/.test(valueCode) || /^".*"$/.test(valueCode)) {
        return 'String'; 
    } else if (valueCode === 'true' || valueCode === 'false') {
        return 'bool';
    }
    return 'int'; // Default type // QUESTION: Is this the best default?
}

const variablesSet = function (block: Blockly.Block, generator: ArduinoGenerator) {
    const variableId = block.getFieldValue('VAR');
    const variable = generator.getVariableName(variableId);
    const value = generator.valueToCode(block, 'VALUE', Order.NONE);
    const type = guessTypeFromValue(value);
    const variableModel = block.getVarModels().find(v => v.getId() === variableId);
    if (variableModel && !variableModel.getType() && value !== '') {
        variableModel.setType(type);
    } else if (variableModel && variableModel.getType() !== type && value !== '') {
        console.warn(`Type mismatch for variable ${variable}: existing type ${variableModel.getType()}, new type ${type}`);
    } else if (!variableModel) {
        console.warn(`Variable model not found for variable ${variable}`);
    }
    const code = `${variable} = ${value};\n`;
    return code;
};

export const variables = {
    variables_get: variablesGet,
    variables_set: variablesSet
};
