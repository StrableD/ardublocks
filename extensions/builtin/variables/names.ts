/**
 * Enum containing the block names for variable operations.
 */
export enum VariablesNames {
    /** Block name for getting a variable's value. */
    GET = 'variables_get',
    /** Block name for setting a variable's value. */
    SET = 'variables_set',
    /** Block name for getting a dynamic variable's value. */
    DYNAMIC_GET = 'variables_get_dynamic',
    /** Block name for setting a dynamic variable's value. */
    DYNAMIC_SET = 'variables_set_dynamic'
}
