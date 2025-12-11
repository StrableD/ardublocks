import * as Blockly from 'blockly/core'
import { Order } from '../../../../generators/arduino'

const controlsIf = function (block: Blockly.Block, generator: Blockly.CodeGenerator) {
    let n = 0
    let code = '',
        branchCode,
        conditionCode
    if (generator.STATEMENT_PREFIX) {
        // Automatic prefix insertion is switched on.
        code += generator.injectId(generator.STATEMENT_PREFIX, block)
    }
    do {
        conditionCode = generator.valueToCode(block, 'IF' + n, Order.NONE) || 'false'
        branchCode = generator.statementToCode(block, 'DO' + n)
        if (generator.STATEMENT_SUFFIX) {
            branchCode =
                generator.prefixLines(
                    generator.injectId(generator.STATEMENT_SUFFIX, block),
                    generator.INDENT
                ) + branchCode
        }
        code += `${n > 0 ? 'else ' : ''}if (${conditionCode}) {\n${branchCode}}\n`
        n++
    } while (block.getInput('IF' + n))

    if (block.getInput('ELSE') || generator.STATEMENT_SUFFIX) {
        let branchCode = block.getInput('ELSE') ? generator.statementToCode(block, 'ELSE') : ''
        if (generator.STATEMENT_SUFFIX) {
            branchCode =
                generator.prefixLines(
                    generator.injectId(generator.STATEMENT_SUFFIX, block),
                    generator.INDENT
                ) + branchCode
        }
        code += `else {\n${branchCode}}\n`
    }
    return code
}

const controlsIfElse = controlsIf

const logicBoolean = function (block: Blockly.Block, _generator: Blockly.CodeGenerator) {
    const value = block.getFieldValue('BOOL')
    const code = value === 'TRUE' ? 'true' : 'false'
    return [code, Order.ATOMIC]
}

const logicCompare = function (block: Blockly.Block, generator: Blockly.CodeGenerator) {
    const OPERATORS: { [key: string]: string } = {
        EQ: '==',
        NEQ: '!=',
        LT: '<',
        LTE: '<=',
        GT: '>',
        GTE: '>='
    }
    const operator: string = OPERATORS[block.getFieldValue('OP')] || '=='
    const argument0 = generator.valueToCode(block, 'A', Order.RELATIONAL) || '0'
    const argument1 = generator.valueToCode(block, 'B', Order.RELATIONAL) || '0'
    const code = `${argument0} ${operator} ${argument1}`
    return [code, Order.RELATIONAL]
}

const logicOperations = function (block: Blockly.Block, generator: Blockly.CodeGenerator) {
    const OPERATORS: { [key: string]: string } = {
        AND: '&&',
        OR: '||'
    }
    const operator: string = OPERATORS[block.getFieldValue('OP')] || '&&'
    const order = operator === '&&' ? Order.LOGICAL_AND : Order.LOGICAL_OR
    const argument0 = generator.valueToCode(block, 'A', order) || 'false'
    const argument1 = generator.valueToCode(block, 'B', order) || 'false'
    const code = `${argument0} ${operator} ${argument1}`
    return [code, order]
}

const logicNegate = function (block: Blockly.Block, generator: Blockly.CodeGenerator) {
    const argument = generator.valueToCode(block, 'BOOL', Order.UNARY_PREFIX) || 'false'
    const code = `!${argument}`
    return [code, Order.UNARY_PREFIX]
}

const logicNull = function (_block: Blockly.Block, _generator: Blockly.CodeGenerator) {
    const code = 'NULL'
    return [code, Order.ATOMIC]
}

const logicTernary = function (block: Blockly.Block, generator: Blockly.CodeGenerator) {
    const condition = generator.valueToCode(block, 'IF', Order.CONDITIONAL) || 'false'
    const valueIf = generator.valueToCode(block, 'THEN', Order.CONDITIONAL) || '0'
    const valueElse = generator.valueToCode(block, 'ELSE', Order.CONDITIONAL) || '0'
    const code = `${condition} ? ${valueIf} : ${valueElse}`
    return [code, Order.CONDITIONAL]
}

export const logic = {
    "controls_if": controlsIf,
    "controls_ifelse": controlsIfElse,
    "logic_boolean": logicBoolean,
    "logic_compare": logicCompare,
    "logic_operation": logicOperations,
    "logic_negate": logicNegate,
    "logic_null": logicNull,
    "logic_ternary": logicTernary
}
