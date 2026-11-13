import { ListsNames, VariablesNames } from './names';

export const listsToolbox = {
    kind: 'category',
    name: 'Lists',
    categorystyle: 'list_category',
    contents: [
        {
            kind: 'block',
            type: ListsNames.CREATE_WITH
        },
        {
            kind: 'block',
            type: ListsNames.REPEAT,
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
            type: ListsNames.LENGTH
        },
        {
            kind: 'block',
            type: ListsNames.IS_EMPTY
        },
        {
            kind: 'block',
            type: ListsNames.INDEX_OF,
            inputs: {
                VALUE: {
                    block: {
                        type: VariablesNames.VARIABLE_GET
                    }
                }
            }
        },
        {
            kind: 'block',
            type: ListsNames.GET_INDEX,
            inputs: {
                VALUE: {
                    block: {
                        type: VariablesNames.VARIABLE_GET
                    }
                }
            }
        },
        {
            kind: 'block',
            type: ListsNames.SET_INDEX,
            inputs: {
                LIST: {
                    block: {
                        type: VariablesNames.VARIABLE_GET
                    }
                }
            }
        },
        /* {
            kind: 'block',
            type: ListsNames.SPLIT,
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
            type: ListsNames.SORT
        }, */ // DISCUSSION: Are these blocks/functions useful enough to be included in the toolbox?
        {
            kind: 'block',
            type: ListsNames.REVERSE
        }
    ]
};
