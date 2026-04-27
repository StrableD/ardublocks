import { Names } from '@/platform/frontend/blocks/names'

export const loopsToolbox = {
    kind: 'category',
    name: 'Loops',
    categorystyle: 'loop_category',
    contents: [
        {
            kind: 'block',
            type: Names.Common.Loops.REPEAT_EXT,
            inputs: {
                TIMES: {
                    shadow: {
                        type: Names.Common.Math.NUMBER,
                        fields: {
                            NUM: 10
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Loops.WHILE_UNTIL
        },
        {
            kind: 'block',
            type: Names.Common.Loops.FOR,
            inputs: {
                FROM: {
                    shadow: {
                        type: Names.Common.Math.NUMBER,
                        fields: {
                            NUM: 1
                        }
                    }
                },
                TO: {
                    shadow: {
                        type: Names.Common.Math.NUMBER,
                        fields: {
                            NUM: 10
                        }
                    }
                },
                BY: {
                    shadow: {
                        type: Names.Common.Math.NUMBER,
                        fields: {
                            NUM: 1
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Loops.FOR_EACH
        },
        {
            kind: 'block',
            type: Names.Common.Loops.FLOW_STATEMENTS
        }
    ]
};
