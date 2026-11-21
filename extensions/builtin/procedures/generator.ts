import type { ArduinoGenerator } from '@ardublocks/extensions/generators/builtin';
import { Order } from '@ardublocks/extensions/generators/builtin';
import type { Block } from 'blockly';
import { guessTypeFromValue } from '../variables/generator'; //TODO: Is this the best way or should the extension be completly self contained? I.e. better type system
import { ProcedureNames } from './names';

interface TypedVariableModel {
    arduinoType?: string;
    getType?: () => string;
}

function getVariableType(varModel: unknown): string {
    const model = varModel as TypedVariableModel | null | undefined;
    if (model?.arduinoType) {
        return model.arduinoType;
    }
    if (model?.getType) {
        const type = model.getType();
        if (type) {
            return type;
        }
    }
    return 'int';
}

function prepareProcedureBlock(block: Block, generator: ArduinoGenerator) {
    const funcName = generator.getProcedureName(block.getFieldValue('NAME'));
    let statement_fix = '';
    if (generator.STATEMENT_PREFIX) {
        statement_fix += generator.injectId(generator.STATEMENT_PREFIX, block);
    }
    if (generator.STATEMENT_SUFFIX) {
        statement_fix += generator.injectId(generator.STATEMENT_SUFFIX, block);
    }
    if (statement_fix) {
        statement_fix = generator.prefixLines(statement_fix, generator.INDENT);
    }

    let loopTrap = '';
    if (generator.INFINITE_LOOP_TRAP) {
        loopTrap = generator.prefixLines(generator.injectId(generator.INFINITE_LOOP_TRAP, block), generator.INDENT);
    }

    let branch = '';
    if (block.getInput('STACK')) {
        branch = generator.statementToCode(block, 'STACK');
    }

    let returnValue = '';
    let returnType = 'void';
    if (block.getInput('RETURN')) {
        const returnBlock = block.getInput('RETURN')?.connection?.targetBlock();
        returnValue = generator.valueToCode(block, 'RETURN', Order.NONE);
        if (returnBlock?.getVarModels().length) {
            const variable = returnBlock?.getVarModels().find(v => v.getName() === returnValue);
            const varType = getVariableType(variable);
            if (varType !== 'int') {
                returnType = varType;
            }
        } else if (returnValue) {
            returnType = guessTypeFromValue(returnValue);
        }
    }

    let xfix = '';
    if (branch && returnValue) {
        xfix = statement_fix;
    }
    if (returnValue) {
        returnValue = `${generator.INDENT}return ${returnValue};\n`;
    }

    const args = [];
    const variables = block.getVarModels(); //DISCUSSION: Should we try to implement local/dev variables for the function?
    for (let i = 0; i < variables.length; i++) {
        const varModel = variables[i];
        const varType = getVariableType(varModel);
        args[i] = `${varType} ${generator.getVariableName(varModel.getId())}`;
    }

    return {
        funcName,
        statement_fix,
        loopTrap,
        branch,
        returnValue,
        returnType,
        xfix,
        args
    };
}

const proceduresDef = (block: Block, generator: ArduinoGenerator) => {
    const { funcName, statement_fix, loopTrap, branch, returnValue, returnType, xfix, args } = prepareProcedureBlock(block, generator);

    let code = `${returnType} ${funcName}(${args.join(', ')}) {\n${statement_fix}${loopTrap}${branch}${xfix}${returnValue}}\n`;

    code = generator.scrub_(block, code);
    generator._customFunctions[`%${funcName}`] = code;
    return null;
};

const proceduresCall = (block: Block, generator: ArduinoGenerator): [string, Order] => {
    const funcName = generator.getProcedureName(block.getFieldValue('NAME'));
    const args = [];
    const variables = block.getVarModels();
    for (let i = 0; i < variables.length; i++) {
        args[i] = generator.valueToCode(block, `ARG${i}`, Order.NONE);
    }
    const code = `${funcName}(${args.join(', ')})`;
    return [code, Order.UNARY_POSTFIX];
};

export const procedures = {
    [ProcedureNames.PROCEDURE_DEFINITION]: proceduresDef,
    [ProcedureNames.PROCEDURE_CALL]: proceduresCall
};
