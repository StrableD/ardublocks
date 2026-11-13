import { LoopsNames, MathNames } from './names';

export const loopsToolbox = {
    kind: 'category',
    name: 'Loops',
    categorystyle: 'loop_category',
    contents: [
        {
            kind: 'block',
            type: LoopsNames.REPEAT_EXT,
            inputs: {
                TIMES: {
                    shadow: {
                        type: MathNames.NUMBER,
                        fields: {
                            NUM: 10
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: LoopsNames.WHILE_UNTIL
        },
        {
            kind: 'block',
            type: LoopsNames.FOR,
            inputs: {
                FROM: {
                    shadow: {
                        type: MathNames.NUMBER,
                        fields: {
                            NUM: 1
                        }
                    }
                },
                TO: {
                    shadow: {
                        type: MathNames.NUMBER,
                        fields: {
                            NUM: 10
                        }
                    }
                },
                BY: {
                    shadow: {
                        type: MathNames.NUMBER,
                        fields: {
                            NUM: 1
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: LoopsNames.FOR_EACH
        },
        {
            kind: 'block',
            type: LoopsNames.FLOW_STATEMENTS
        }
    ]
};
