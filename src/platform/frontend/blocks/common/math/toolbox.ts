import { Names } from '@/platform/frontend/blocks/names'

export const mathToolbox = {
    kind: 'category',
    name: 'Math',
    categorystyle: 'math_category',
    contents: [
        {
            kind: 'block',
            type: Names.Common.Math.NUMBER,
            fields: {
                NUM: 123
            }
        },
        {
            kind: 'block',
            type: Names.Common.Math.ARITHMETIC,
            inputs: {
                A: {
                    shadow: {
                        type: Names.Common.Math.NUMBER,
                        fields: {
                            NUM: 1
                        }
                    }
                },
                B: {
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
            type: Names.Common.Math.SINGLE,
            inputs: {
                NUM: {
                    shadow: {
                        type: Names.Common.Math.NUMBER,
                        fields: {
                            NUM: 9
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Math.TRIG,
            inputs: {
                NUM: {
                    shadow: {
                        type: Names.Common.Math.NUMBER,
                        fields: {
                            NUM: 45
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Math.CONSTANT
        },
        {
            kind: 'block',
            type: Names.Common.Math.NUMBER_PROPERTY,
            inputs: {
                NUMBER_TO_CHECK: {
                    shadow: {
                        type: Names.Common.Math.NUMBER,
                        fields: {
                            NUM: 0
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Math.ROUND,
            fields: {
                OP: 'ROUND'
            },
            inputs: {
                NUM: {
                    shadow: {
                        type: Names.Common.Math.NUMBER,
                        fields: {
                            NUM: 3.1
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Math.ON_LIST,
            fields: {
                OP: 'SUM'
            }
        },
        {
            kind: 'block',
            type: Names.Common.Math.MODULO,
            inputs: {
                DIVIDEND: {
                    shadow: {
                        type: Names.Common.Math.NUMBER,
                        fields: {
                            NUM: 64
                        }
                    }
                },
                DIVISOR: {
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
            type: Names.Common.Math.CONSTRAIN,

            inputs: {
                VALUE: {
                    shadow: {
                        type: Names.Common.Math.NUMBER,
                        fields: {
                            NUM: 50
                        }
                    }
                },
                LOW: {
                    shadow: {
                        type: Names.Common.Math.NUMBER,
                        fields: {
                            NUM: 1
                        }
                    }
                },
                HIGH: {
                    shadow: {
                        type: Names.Common.Math.NUMBER,
                        fields: {
                            NUM: 100
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Math.RANDOM_INT,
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
                            NUM: 100
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: Names.Common.Math.RANDOM_FLOAT
        },
        {
            kind: 'block',
            type: Names.Common.Math.ATAN2,
            inputs: {
                X: {
                    shadow: {
                        type: Names.Common.Math.NUMBER,
                        fields: {
                            NUM: 1
                        }
                    }
                },
                Y: {
                    shadow: {
                        type: Names.Common.Math.NUMBER,
                        fields: {
                            NUM: 1
                        }
                    }
                }
            }
        }
    ]
};
