import { Names } from '@/platform/frontend/blocks/names'

export const logicToolbox = {
    kind: 'category',
    name: 'Logic',
    categorystyle: 'logic_category',
    contents: [
        {
            kind: 'block',
            type: Names.Common.Logic.IF
        },
        {
            kind: 'block',
            type: Names.Common.Logic.COMPARE
        },
        {
            kind: 'block',
            type: Names.Common.Logic.OPERATION
        },
        {
            kind: 'block',
            type: Names.Common.Logic.NEGATE
        },
        {
            kind: 'block',
            type: Names.Common.Logic.BOOLEAN
        },
        {
            kind: 'block',
            type: Names.Common.Logic.NULL
        },
        {
            kind: 'block',
            type: Names.Common.Logic.TERNARY
        }
    ]
};
