import { TextNames, VariableNames } from "./names";

export const textToolbox = {
    kind: 'category',
    name: 'Text',
    categorystyle: 'text_category',
    contents: [
        {
            kind: 'block',
            type: TextNames.TEXT
        },
        {
            kind: 'block',
            type: TextNames.JOIN
        },
        {
            kind: 'block',
            type: TextNames.APPEND,
            inputs: {
                TEXT: {
                    shadow: {
                        type: TextNames.TEXT,
                        fields: {
                            TEXT: ''
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: TextNames.LENGTH,
            inputs: {
                VALUE: {
                    shadow: {
                        type: TextNames.TEXT,
                        fields: {
                            TEXT: 'abc'
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: TextNames.IS_EMPTY,
            inputs: {
                VALUE: {
                    shadow: {
                        type: TextNames.TEXT,
                        fields: {
                            TEXT: ''
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: TextNames.INDEX_OF,
            inputs: {
                VALUE: {
                    block: {
                        type: VariableNames.GET
                    }
                },
                FIND: {
                    shadow: {
                        type: TextNames.TEXT,
                        fields: {
                            TEXT: 'abc'
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: TextNames.CHAR_AT,
            inputs: {
                VALUE: {
                    block: {
                        type: VariableNames.GET
                    }
                }
            }
        },
        {
            kind: 'block',
            type: TextNames.GET_SUBSTRING,
            inputs: {
                STRING: {
                    block: {
                        type: VariableNames.GET
                    }
                }
            }
        },
        {
            kind: 'block',
            type: TextNames.CHANGE_CASE,
            inputs: {
                TEXT: {
                    shadow: {
                        type: TextNames.TEXT,
                        fields: {
                            TEXT: 'abc'
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: TextNames.TRIM,
            inputs: {
                TEXT: {
                    shadow: {
                        type: TextNames.TEXT,
                        fields: {
                            TEXT: 'abc'
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: TextNames.COUNT,
            inputs: {
                SUB: {
                    shadow: {
                        type: TextNames.TEXT,
                        fields: {
                            TEXT: 'abc'
                        }
                    }
                },
                TEXT: {
                    shadow: {
                        type: TextNames.TEXT,
                        fields: {
                            TEXT: 'abc'
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: TextNames.REPLACE,
            inputs: {
                FROM: {
                    shadow: {
                        type: TextNames.TEXT,
                        fields: {
                            TEXT: 'xyz'
                        }
                    }
                },
                TO: {
                    shadow: {
                        type: TextNames.TEXT,
                        fields: {
                            TEXT: 'def'
                        }
                    }
                },
                TEXT: {
                    shadow: {
                        type: TextNames.TEXT,
                        fields: {
                            TEXT: 'abcxyz'
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: TextNames.REVERSE,
            inputs: {
                TEXT: {
                    shadow: {
                        type: TextNames.TEXT,
                        fields: {
                            TEXT: 'abc'
                        }
                    }
                }
            }
        }
    ]
};
