import type { Block } from 'blockly';
import { Order } from '@/features/extensions/generators/builtin/arduino';
import { LogicNames } from './names';
import { BlockWithReturn, CodeGenerator, ForBlock } from '@/features';

const controlsIf = function (block: Block, generator: CodeGenerator) {
    let n = 0;
    let code = '',
        branchCode,
        conditionCode;
    if (generator.STATEMENT_PREFIX) {
        // Automatic prefix insertion is switched on.
        code += generator.injectId(generator.STATEMENT_PREFIX, block);
    }
    do {
        conditionCode = generator.valueToCode(block, 'IF' + n, Order.NONE) || 'false';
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

const logicBoolean = function (block: Block, _generator: CodeGenerator): BlockWithReturn {
    const value = block.getFieldValue('BOOL');
    const code = value === 'TRUE' ? 'true' : 'false';
    return [code, Order.ATOMIC];
};

const logicCompare = function (block: Block, generator: CodeGenerator): BlockWithReturn {
    const OPERATORS: { [key: string]: string } = {
        EQ: '==',
        NEQ: '!=',
        LT: '<',
        LTE: '<=',
        GT: '>',
        GTE: '>='
    };
    const operator: string = OPERATORS[block.getFieldValue('OP')];
    const argument0 = generator.valueToCode(block, 'A', Order.RELATIONAL) || '0';
    const argument1 = generator.valueToCode(block, 'B', Order.RELATIONAL) || '0';
    const code = `${argument0} ${operator} ${argument1}`;
    return [code, Order.RELATIONAL];
};

const logicOperations = function (block: Block, generator: CodeGenerator): BlockWithReturn {
    const OPERATORS: { [key: string]: string } = {
        AND: '&&',
        OR: '||'
    };
    const operator: string = OPERATORS[block.getFieldValue('OP')];
    const order = operator === '&&' ? Order.LOGICAL_AND : Order.LOGICAL_OR;
    const argument0 = generator.valueToCode(block, 'A', order) || 'false';
    const argument1 = generator.valueToCode(block, 'B', order) || 'false';
    const code = `${argument0} ${operator} ${argument1}`;
    return [code, order];
};

const logicNegate = function (block: Block, generator: CodeGenerator): BlockWithReturn {
    const argument = generator.valueToCode(block, 'BOOL', Order.UNARY_PREFIX) || 'false';
    const code = `!${argument}`;
    return [code, Order.UNARY_PREFIX];
};

const logicNull = function (_block: Block, _generator: CodeGenerator): BlockWithReturn {
    const code = 'NULL';
    return [code, Order.ATOMIC];
};

const logicTernary = function (block: Block, generator: CodeGenerator): BlockWithReturn {
    const condition = generator.valueToCode(block, 'IF', Order.CONDITIONAL) || 'false';
    const valueIf = generator.valueToCode(block, 'THEN', Order.CONDITIONAL) || 'false';
    const valueElse = generator.valueToCode(block, 'ELSE', Order.CONDITIONAL) || 'false';
    const code = `${condition} ? ${valueIf} : ${valueElse}`;
    return [code, Order.CONDITIONAL];
};

export const logic = {
    [LogicNames.IF]: controlsIf,
    [LogicNames.IF_ELSE]: controlsIfElse,
    [LogicNames.BOOLEAN]: logicBoolean,
    [LogicNames.COMPARE]: logicCompare,
    [LogicNames.OPERATION]: logicOperations,
    [LogicNames.NEGATE]: logicNegate,
    [LogicNames.NULL]: logicNull,
    [LogicNames.TERNARY]: logicTernary
} satisfies ForBlock;
