import * as Blockly from 'blockly/core';
import { GeneratorOrder } from '@/frontend/blocks';
import { Names } from '@/frontend/blocks/names'

const controlsIf = function (block: Blockly.Block, generator: Blockly.CodeGenerator) {
    let n = 0;
    let code = '',
        branchCode,
        conditionCode;
    if (generator.STATEMENT_PREFIX) {
        // Automatic prefix insertion is switched on.
        code += generator.injectId(generator.STATEMENT_PREFIX, block);
    }
    do {
        conditionCode = generator.valueToCode(block, 'IF' + n, GeneratorOrder.Arduino.NONE) || 'false';
        branchCode = generator.statementToCode(block, 'DO' + n);
        if (generator.STATEMENT_SUFFIX) {
            branchCode = generator.prefixLines(generator.injectId(generator.STATEMENT_SUFFIX, block), generator.INDENT) + branchCode;
        }
        code += `${n > 0 ? ' else ' : ''}if (${conditionCode}) {\n${branchCode}}`;
        n++;
    } while (block.getInput('IF' + n));

    if (block.getInput('ELSE') || generator.STATEMENT_SUFFIX) {
        let branchCode = block.getInput('ELSE') ? generator.statementToCode(block, 'ELSE') : '';
        if (generator.STATEMENT_SUFFIX) {
            branchCode = generator.prefixLines(generator.injectId(generator.STATEMENT_SUFFIX, block), generator.INDENT) + branchCode;
        }
        code += ` else {\n${branchCode}}`;
    }
    return code + '\n';
};

const controlsIfElse = controlsIf;

const logicBoolean = function (block: Blockly.Block, _generator: Blockly.CodeGenerator) {
    const value = block.getFieldValue('BOOL');
    const code = value === 'TRUE' ? 'true' : 'false';
    return [code, GeneratorOrder.Arduino.ATOMIC];
};

const logicCompare = function (block: Blockly.Block, generator: Blockly.CodeGenerator) {
    const OPERATORS: { [key: string]: string } = {
        EQ: '==',
        NEQ: '!=',
        LT: '<',
        LTE: '<=',
        GT: '>',
        GTE: '>='
    };
    const operator: string = OPERATORS[block.getFieldValue('OP')] || '==';
    const argument0 = generator.valueToCode(block, 'A', GeneratorOrder.Arduino.RELATIONAL) || '0';
    const argument1 = generator.valueToCode(block, 'B', GeneratorOrder.Arduino.RELATIONAL) || '0';
    const code = `${argument0} ${operator} ${argument1}`;
    return [code, GeneratorOrder.Arduino.RELATIONAL];
};

const logicOperations = function (block: Blockly.Block, generator: Blockly.CodeGenerator) {
    const OPERATORS: { [key: string]: string } = {
        AND: '&&',
        OR: '||'
    };
    const operator: string = OPERATORS[block.getFieldValue('OP')] || '&&';
    const order = operator === '&&' ? GeneratorOrder.Arduino.LOGICAL_AND : GeneratorOrder.Arduino.LOGICAL_OR;
    const argument0 = generator.valueToCode(block, 'A', order) || 'false';
    const argument1 = generator.valueToCode(block, 'B', order) || 'false';
    const code = `${argument0} ${operator} ${argument1}`;
    return [code, order];
};

const logicNegate = function (block: Blockly.Block, generator: Blockly.CodeGenerator) {
    const argument = generator.valueToCode(block, 'BOOL', GeneratorOrder.Arduino.UNARY_PREFIX) || 'false';
    const code = `!${argument}`;
    return [code, GeneratorOrder.Arduino.UNARY_PREFIX];
};

const logicNull = function (_block: Blockly.Block, _generator: Blockly.CodeGenerator) {
    const code = 'NULL';
    return [code, GeneratorOrder.Arduino.ATOMIC];
};

const logicTernary = function (block: Blockly.Block, generator: Blockly.CodeGenerator) {
    const condition = generator.valueToCode(block, 'IF', GeneratorOrder.Arduino.CONDITIONAL) || 'false';
    const valueIf = generator.valueToCode(block, 'THEN', GeneratorOrder.Arduino.CONDITIONAL) || '0';
    const valueElse = generator.valueToCode(block, 'ELSE', GeneratorOrder.Arduino.CONDITIONAL) || '0';
    const code = `${condition} ? ${valueIf} : ${valueElse}`;
    return [code, GeneratorOrder.Arduino.CONDITIONAL];
};

export const logic = {
    [Names.Common.Logic.IF]: controlsIf,
    [Names.Common.Logic.IF_ELSE]: controlsIfElse,
    [Names.Common.Logic.BOOLEAN]: logicBoolean,
    [Names.Common.Logic.COMPARE]: logicCompare,
    [Names.Common.Logic.OPERATION]: logicOperations,
    [Names.Common.Logic.NEGATE]: logicNegate,
    [Names.Common.Logic.NULL]: logicNull,
    [Names.Common.Logic.TERNARY]: logicTernary
};
