import type { BlockWithReturn } from '@ardublocks/extensions/generators';
import type { ArduinoGenerator } from '@ardublocks/extensions/generators/builtin';
import { Order } from '@ardublocks/extensions/generators/builtin';
import { logger } from '@ardublocks/logging/frontend';
import type { Block } from 'blockly';
import { VariablesNames } from './names';
import { inferVariableTypes } from './typeInference';

/**
 * Generates code for getting the value of a variable.
 * @param block - The {@link Block} to generate code for
 * @param generator - The {@link Generators.Arduino} instance to use for code generation
 * @returns An array containing the variable name and the order of operations for the generated code
 */
const variablesGet = (block: Block, generator: ArduinoGenerator): BlockWithReturn => {
    const variable = generator.getVariableName(block.getFieldValue('VAR'));
    return [variable, Order.ATOMIC];
};

/**
 * Guesses the type of a variable based on its value.
 * This is a simple heuristic that checks if the value looks like an integer, a float, a string, or a boolean.
 * @param valueCode - The code representing the value assigned to the variable
 * @returns The guessed type as a string
 * @internal
 */ //TODO: Add good type system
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

/**
 * Generates code for setting the value of a variable.
 * It also attempts to infer the type of the variable from the assigned value and updates the variable model accordingly.
 * @param block - The {@link Block} to generate code for
 * @param generator - The {@link Generators.Arduino} instance to use for code generation
 * @returns A string of code that assigns the value to the variable
 */
const variablesSet = (block: Block, generator: ArduinoGenerator) => {
    const variableId = block.getFieldValue('VAR');
    const variable = generator.getVariableName(variableId);
    const value = generator.valueToCode(block, 'VALUE', Order.NONE);

    const inferences = inferVariableTypes(block.workspace);
    const inference = inferences.get(variableId);

    // If not uninitialized and not conflict, use the inferred type.
    // Otherwise fallback to guessing from value code (or default 'int' if empty/unrecognized).
    let type = 'int';
    if (inference && !inference.uninitialized && !inference.conflict) {
        type = inference.type;
    } else {
        type = guessTypeFromValue(value); // fallback
    }

    const variableModel = block.workspace.getVariableMap().getVariableById(variableId) as (Blockly.VariableModel & { arduinoType?: string }) | null;
    if (variableModel) {
        variableModel.arduinoType = type;
    } else {
        logger.warn(`Variable model not found for variable ${variable}`);
    }
    const code = `${variable} = ${value};\n`;
    return code;
};

/**
 * An object that maps variable block names to their corresponding code generation functions.
 * This is used by the {@link Generators.Arduino} instance to generate code for variable blocks.
 * The keys are the block names defined in {@link Names.Common.Variables}, and the values are the code generation functions defined above.
 */
export const variables = {
    [VariablesNames.GET]: variablesGet,
    [VariablesNames.SET]: variablesSet
};
