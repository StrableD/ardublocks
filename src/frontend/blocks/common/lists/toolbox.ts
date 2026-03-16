import { Names } from '@/frontend/blocks/names'

export const listsToolbox = {
    kind: 'category',
    name: 'Lists',
    categorystyle: 'list_category',
    contents: [
        {
            kind: 'block',
            type: Names.Common.Lists.CREATE_WITH
        },
        {
            kind: 'block',
            type: Names.Common.Lists.REPEAT,
            inputs: {
                NUM: {
                    shadow: {
                        type: 'math_number',
                        fields: {
                            NUM: 5
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Lists.LENGTH
        },
        {
            kind: 'block',
            type: Names.Common.Lists.IS_EMPTY
        },
        {
            kind: 'block',
            type: Names.Common.Lists.INDEX_OF,
            inputs: {
                VALUE: {
                    block: {
                        type: Names.Common.Variables.GET
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Lists.GET_INDEX,
            inputs: {
                VALUE: {
                    block: {
                        type: Names.Common.Variables.GET
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Lists.SET_INDEX,
            inputs: {
                LIST: {
                    block: {
                        type: Names.Common.Variables.GET
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Lists.GET_SUBLIST,
            inputs: {
                LIST: {
                    block: {
                        type: Names.Common.Variables.GET
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Lists.SPLIT,
            inputs: {
                DELIM: {
                    shadow: {
                        type: 'text',
                        fields: {
                            TEXT: ','
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Lists.SORT
        },
        {
            kind: 'block',
            type: Names.Common.Lists.REVERSE
        }
    ]
};