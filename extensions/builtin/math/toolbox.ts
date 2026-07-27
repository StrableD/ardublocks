import { MathNames } from './names';

export const mathToolbox = {
    kind: 'category',
    name: 'Math',
    categorystyle: 'math_category',
    contents: [
        {
            kind: 'block',
            type: MathNames.NUMBER,
            fields: {
                NUM: 123
            }
        },
        {
            kind: 'block',
            type: MathNames.ARITHMETIC,
            inputs: {
                A: {
                    shadow: {
                        type: MathNames.NUMBER,
                        fields: {
                            NUM: 1
                        }
                    }
                },
                B: {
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
            type: MathNames.SINGLE,
            inputs: {
                NUM: {
                    shadow: {
                        type: MathNames.NUMBER,
                        fields: {
                            NUM: 9
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: MathNames.TRIG,
            inputs: {
                NUM: {
                    shadow: {
                        type: MathNames.NUMBER,
                        fields: {
                            NUM: 45
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: MathNames.CONSTANT
        },
        {
            kind: 'block',
            type: MathNames.NUMBER_PROPERTY,
            inputs: {
                NUMBER_TO_CHECK: {
                    shadow: {
                        type: MathNames.NUMBER,
                        fields: {
                            NUM: 0
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: MathNames.ROUND,
            fields: {
                OP: 'ROUND'
            },
            inputs: {
                NUM: {
                    shadow: {
                        type: MathNames.NUMBER,
                        fields: {
                            NUM: 3.1
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: MathNames.ON_LIST,
            fields: {
                OP: 'SUM'
            }
        },
        {
            kind: 'block',
            type: MathNames.MODULO,
            inputs: {
                DIVIDEND: {
                    shadow: {
                        type: MathNames.NUMBER,
                        fields: {
                            NUM: 64
                        }
                    }
                },
                DIVISOR: {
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
            type: MathNames.CONSTRAIN,

            inputs: {
                VALUE: {
                    shadow: {
                        type: MathNames.NUMBER,
                        fields: {
                            NUM: 50
                        }
                    }
                },
                LOW: {
                    shadow: {
                        type: MathNames.NUMBER,
                        fields: {
                            NUM: 1
                        }
                    }
                },
                HIGH: {
                    shadow: {
                        type: MathNames.NUMBER,
                        fields: {
                            NUM: 100
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: MathNames.RANDOM_INT,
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
                            NUM: 100
                        }
                    }
                }
            }
        },
        {
            kind: 'block',
            type: MathNames.RANDOM_FLOAT
        },
        {
            kind: 'block',
            type: MathNames.ATAN2,
            inputs: {
                X: {
                    shadow: {
                        type: MathNames.NUMBER,
                        fields: {
                            NUM: 1
                        }
                    }
                },
                Y: {
                    shadow: {
                        type: MathNames.NUMBER,
                        fields: {
                            NUM: 1
                        }
                    }
                }
            }
        }
    ]
};
