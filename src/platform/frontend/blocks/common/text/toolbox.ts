import { Names } from '@/platform/frontend/blocks/names'

export const textToolbox = {
    kind: 'category',
    name: 'Text',
    categorystyle: 'text_category',
    contents: [
        {
            kind: 'block',
            type: Names.Common.Text.TEXT
        },
        {
            kind: 'block',
            type: Names.Common.Text.JOIN
        },
        {
            kind: 'block',
            type: Names.Common.Text.APPEND,
            inputs: {
                TEXT: {
                    shadow: {
                        type: Names.Common.Text.TEXT,
                        fields: {
                            TEXT: ''
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Text.LENGTH,
            inputs: {
                VALUE: {
                    shadow: {
                        type: Names.Common.Text.TEXT,
                        fields: {
                            TEXT: 'abc'
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Text.IS_EMPTY,
            inputs: {
                VALUE: {
                    shadow: {
                        type: Names.Common.Text.TEXT,
                        fields: {
                            TEXT: ''
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Text.INDEX_OF,
            inputs: {
                VALUE: {
                    block: {
                        type: Names.Common.Variables.GET
                    }
                },
                FIND: {
                    shadow: {
                        type: Names.Common.Text.TEXT,
                        fields: {
                            TEXT: 'abc'
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Text.CHAR_AT,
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
            type: Names.Common.Text.GET_SUBSTRING,
            inputs: {
                STRING: {
                    block: {
                        type: Names.Common.Variables.GET
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Text.CHANGE_CASE,
            inputs: {
                TEXT: {
                    shadow: {
                        type: Names.Common.Text.TEXT,
                        fields: {
                            TEXT: 'abc'
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Text.TRIM,
            inputs: {
                TEXT: {
                    shadow: {
                        type: Names.Common.Text.TEXT,
                        fields: {
                            TEXT: 'abc'
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Text.COUNT,
            inputs: {
                SUB: {
                    shadow: {
                        type: Names.Common.Text.TEXT,
                        fields: {
                            TEXT: 'abc'
                        }
                    }
                },
                TEXT: {
                    shadow: {
                        type: Names.Common.Text.TEXT,
                        fields: {
                            TEXT: 'abc'
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Text.REPLACE,
            inputs: {
                FROM: {
                    shadow: {
                        type: Names.Common.Text.TEXT,
                        fields: {
                            TEXT: 'xyz'
                        }
                    }
                },
                TO: {
                    shadow: {
                        type: Names.Common.Text.TEXT,
                        fields: {
                            TEXT: 'def'
                        }
                    }
                },
                TEXT: {
                    shadow: {
                        type: Names.Common.Text.TEXT,
                        fields: {
                            TEXT: 'abcxyz'
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Text.REVERSE,
            inputs: {
                TEXT: {
                    shadow: {
                        type: Names.Common.Text.TEXT,
                        fields: {
                            TEXT: 'abc'
                        }
                    }
                }
            }
        }
    ]
};
