import { LogicNames } from "./names";

export const logicToolbox = {
    kind: 'category',
    name: 'Logic',
    categorystyle: 'logic_category',
    contents: [
        {
            kind: 'block',
            type: LogicNames.IF
        },
        {
            kind: 'block',
            type: LogicNames.COMPARE
        },
        {
            kind: 'block',
            type: LogicNames.OPERATION
        },
        {
            kind: 'block',
            type: LogicNames.NEGATE
        },
        {
            kind: 'block',
            type: LogicNames.BOOLEAN
        },
        {
            kind: 'block',
            type: LogicNames.NULL
        },
        {
            kind: 'block',
            type: LogicNames.TERNARY
        }
    ]
};
