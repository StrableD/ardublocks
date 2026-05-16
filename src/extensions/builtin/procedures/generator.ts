import * as Blockly from 'blockly/core';
import { Generators, GeneratorOrder } from '@/platform/frontend/blocks';
import { ProcedureNames } from './names';
import { guessTypeFromValue } from '../variables/generator'; //TODO: Is this the best way or should the extension be completly self contained?

function prepareProcedureBlock(block: Blockly.Block, generator: typeof Generators.Arduino) {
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
        returnValue = generator.valueToCode(block, 'RETURN', GeneratorOrder.Arduino.NONE);
        if (returnBlock?.getVarModels().length) {
            const variable = returnBlock?.getVarModels().find(v => v.getName() === returnValue);
            if (variable && variable.getType()) returnType = variable.getType();
        } else if (returnValue) {
            returnType = guessTypeFromValue(returnValue);
        }
    }

    let xfix = '';
    if (branch && returnValue) {
        xfix = statement_fix;
    }
    if (returnValue) {
        returnValue = generator.INDENT + 'return ' + returnValue + ';\n';
    }

    const args = [];
    const variables = block.getVars();
    for (let i = 0; i < variables.length; i++) {
        args[i] = generator.getVariableName(variables[i]);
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

const proceduresDef = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const { funcName, statement_fix, loopTrap, branch, returnValue, returnType, xfix, args } = prepareProcedureBlock(block, generator);

    let code = returnType + ' ' + funcName + '(' + args.join(', ') + ') {\n' + statement_fix + loopTrap + branch + xfix + returnValue + '}\n';

    code = generator.scrub_(block, code);
    generator._customFunctions['%' + funcName] = code;
    return null;
};

const proceduresCall = function (block: Blockly.Block, generator: typeof Generators.Arduino): [string, GeneratorOrder<'Arduino'>] {
    const funcName = generator.getProcedureName(block.getFieldValue('NAME'));
    const args = [];
    const variables = block.getVars();
    for (let i = 0; i < variables.length; i++) {
        args[i] = generator.valueToCode(block, 'ARG' + i, GeneratorOrder.Arduino.NONE);
    }
    const code = funcName + '(' + args.join(', ') + ')';
    return [code, GeneratorOrder.Arduino.UNARY_POSTFIX];
};

export const procedures = {
    [ProcedureNames.PROCEDURE_DEFINITION]: proceduresDef,
    [ProcedureNames.PROCEDURE_CALL]: proceduresCall
};
