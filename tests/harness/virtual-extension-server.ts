import type { FrontendExtension } from '@ardublocks/extensions/frontend';
import { defineExtension } from '@ardublocks/extensions/sdk';
import type * as Blockly from 'blockly';
import type { MockWailsIPCBridge } from './ipc-bridge';

interface MockGenerator {
    _customFunctions?: Record<string, string>;
    _includes?: Record<string, string>;
    _definitions?: Record<string, string>;
    [key: string]: unknown;
}

export interface VirtualExtensionCatalogEntry {
    origin: 'builtin' | 'first-party' | 'third-party';
    manifest: {
        manifestVersion: number;
        id: string;
        name: string;
        version: string;
        license?: string;
        description?: string;
        authors?: Array<{ name: string; email?: string; url?: string }>;
        repository?: string;
        libraries?: Record<string, Array<{ name: string; version?: string }>>;
        entry: string;
        contributions: {
            blocks: boolean;
            toolbox: boolean;
            generators: string[];
        };
    };
}

/**
 * Block definitions for test extensions.
 */
const builtinBlockDefinitions = {
    controls_if: {
        init(this: Blockly.Block) {
            this.jsonInit({
                type: 'controls_if',
                message0: 'if %1 then %2',
                args0: [
                    { type: 'input_value', name: 'IF0', check: 'Boolean' },
                    { type: 'input_statement', name: 'DO0' }
                ],
                previousStatement: null,
                nextStatement: null,
                colour: 210
            });
        }
    },
    controls_repeat_ext: {
        init(this: Blockly.Block) {
            this.jsonInit({
                type: 'controls_repeat_ext',
                message0: 'repeat %1 times %2',
                args0: [
                    { type: 'input_value', name: 'TIMES', check: 'Number' },
                    { type: 'input_statement', name: 'DO' }
                ],
                previousStatement: null,
                nextStatement: null,
                colour: 120
            });
        }
    },
    math_number: {
        init(this: Blockly.Block) {
            this.jsonInit({
                type: 'math_number',
                message0: '%1',
                args0: [{ type: 'field_number', name: 'NUM', value: 0 }],
                output: 'Number',
                colour: 230
            });
        }
    },
    digital_write: {
        init(this: Blockly.Block) {
            this.jsonInit({
                type: 'digital_write',
                message0: 'set digital pin %1 to %2',
                args0: [
                    { type: 'field_number', name: 'PIN', value: 13 },
                    {
                        type: 'field_dropdown',
                        name: 'STATE',
                        options: [
                            ['HIGH', 'HIGH'],
                            ['LOW', 'LOW']
                        ]
                    }
                ],
                previousStatement: null,
                nextStatement: null,
                colour: 230
            });
        }
    },
    digital_read: {
        init(this: Blockly.Block) {
            this.jsonInit({
                type: 'digital_read',
                message0: 'read digital pin %1',
                args0: [{ type: 'field_number', name: 'PIN', value: 2 }],
                output: 'Boolean',
                colour: 230
            });
        }
    },
    analog_read: {
        init(this: Blockly.Block) {
            this.jsonInit({
                type: 'analog_read',
                message0: 'read analog pin %1',
                args0: [{ type: 'field_input', name: 'PIN', text: 'A0' }],
                output: 'Number',
                colour: 230
            });
        }
    },
    time_delay: {
        init(this: Blockly.Block) {
            this.jsonInit({
                type: 'time_delay',
                message0: 'wait %1 ms',
                args0: [{ type: 'field_number', name: 'DELAY', value: 1000 }],
                previousStatement: null,
                nextStatement: null,
                colour: 120
            });
        }
    },
    time_millis: {
        init(this: Blockly.Block) {
            this.jsonInit({
                type: 'time_millis',
                message0: 'current time (ms)',
                output: 'Number',
                colour: 120
            });
        }
    },
    servo_attach: {
        init(this: Blockly.Block) {
            this.jsonInit({
                type: 'servo_attach',
                message0: 'attach servo to pin %1',
                args0: [{ type: 'field_number', name: 'PIN', value: 9 }],
                previousStatement: null,
                nextStatement: null,
                colour: 65
            });
        }
    },
    servo_write: {
        init(this: Blockly.Block) {
            this.jsonInit({
                type: 'servo_write',
                message0: 'set servo angle to %1',
                args0: [{ type: 'field_number', name: 'ANGLE', value: 90 }],
                previousStatement: null,
                nextStatement: null,
                colour: 65
            });
        }
    }
};

/**
 * Virtual Extension Service & Dynamic Asset Delivery simulation.
 */
export class VirtualExtensionServer {
    private catalog: Map<string, VirtualExtensionCatalogEntry> = new Map();
    private moduleMap: Map<string, FrontendExtension> = new Map();

    constructor(private bridge: MockWailsIPCBridge) {
        this.populateDefaults();
        this.registerIpcBindings();
    }

    private populateDefaults(): void {
        // Builtin Logic Extension
        this.addExtension(
            {
                origin: 'builtin',
                manifest: {
                    manifestVersion: 1,
                    id: 'logic',
                    name: 'Logic',
                    version: '1.0.0',
                    license: 'MIT',
                    description: 'Built-in logic blocks',
                    entry: './',
                    contributions: {
                        blocks: true,
                        toolbox: true,
                        generators: ['arduino']
                    }
                }
            },
            defineExtension({
                manifest: {
                    manifestVersion: 1,
                    id: 'logic',
                    name: 'Logic',
                    version: '1.0.0',
                    entry: './',
                    contributions: { blocks: true, toolbox: true, generators: ['arduino'] }
                },
                origin: 'builtin',
                contributes: {
                    blocks: {
                        controls_if: builtinBlockDefinitions.controls_if
                    },
                    toolbox: {
                        kind: 'category',
                        name: 'Logic',
                        categorystyle: 'logic_category',
                        contents: [{ kind: 'block', type: 'controls_if' }]
                    },
                    generator: {
                        arduino: {
                            controls_if: (_block: Blockly.Block, generator: MockGenerator) => {
                                const code = 'if (true) {\n  // logic\n}\n';
                                if (generator?._customFunctions) {
                                    generator._customFunctions.loop = `void loop() {\n  ${code}}\n`;
                                }
                                return code;
                            }
                        }
                    }
                }
            }) as unknown as FrontendExtension
        );

        // Builtin Loops Extension
        this.addExtension(
            {
                origin: 'builtin',
                manifest: {
                    manifestVersion: 1,
                    id: 'loops',
                    name: 'Loops',
                    version: '1.0.0',
                    entry: './',
                    contributions: {
                        blocks: true,
                        toolbox: true,
                        generators: ['arduino']
                    }
                }
            },
            defineExtension({
                manifest: {
                    manifestVersion: 1,
                    id: 'loops',
                    name: 'Loops',
                    version: '1.0.0',
                    entry: './',
                    contributions: { blocks: true, toolbox: true, generators: ['arduino'] }
                },
                origin: 'builtin',
                contributes: {
                    blocks: {
                        controls_repeat_ext: builtinBlockDefinitions.controls_repeat_ext
                    },
                    toolbox: {
                        kind: 'category',
                        name: 'Loops',
                        categorystyle: 'loop_category',
                        contents: [{ kind: 'block', type: 'controls_repeat_ext' }]
                    },
                    generator: {
                        arduino: {
                            controls_repeat_ext: (_block: Blockly.Block, generator: MockGenerator) => {
                                const code = 'for (int i = 0; i < 10; i++) {\n  // loop\n}\n';
                                if (generator?._customFunctions) {
                                    generator._customFunctions.loop = `void loop() {\n  ${code}}\n`;
                                }
                                return code;
                            }
                        }
                    }
                }
            }) as unknown as FrontendExtension
        );

        // Builtin Math Extension
        this.addExtension(
            {
                origin: 'builtin',
                manifest: {
                    manifestVersion: 1,
                    id: 'math',
                    name: 'Math',
                    version: '1.0.0',
                    entry: './',
                    contributions: {
                        blocks: true,
                        toolbox: true,
                        generators: ['arduino']
                    }
                }
            },
            defineExtension({
                manifest: {
                    manifestVersion: 1,
                    id: 'math',
                    name: 'Math',
                    version: '1.0.0',
                    entry: './',
                    contributions: { blocks: true, toolbox: true, generators: ['arduino'] }
                },
                origin: 'builtin',
                contributes: {
                    blocks: {
                        math_number: builtinBlockDefinitions.math_number
                    },
                    toolbox: {
                        kind: 'category',
                        name: 'Math',
                        categorystyle: 'math_category',
                        contents: [{ kind: 'block', type: 'math_number' }]
                    },
                    generator: {
                        arduino: {
                            math_number: () => ['0', 0]
                        }
                    }
                }
            }) as unknown as FrontendExtension
        );

        // First-party IO Extension
        this.addExtension(
            {
                origin: 'first-party',
                manifest: {
                    manifestVersion: 1,
                    id: 'io',
                    name: 'IO',
                    version: '1.0.0',
                    description: 'Digital and analog pin operations',
                    entry: './',
                    contributions: {
                        blocks: true,
                        toolbox: true,
                        generators: ['arduino']
                    }
                }
            },
            defineExtension({
                manifest: {
                    manifestVersion: 1,
                    id: 'io',
                    name: 'IO',
                    version: '1.0.0',
                    entry: './',
                    contributions: { blocks: true, toolbox: true, generators: ['arduino'] }
                },
                origin: 'first-party',
                contributes: {
                    blocks: {
                        digital_write: builtinBlockDefinitions.digital_write,
                        digital_read: builtinBlockDefinitions.digital_read,
                        analog_read: builtinBlockDefinitions.analog_read
                    },
                    toolbox: {
                        kind: 'category',
                        name: 'Pin IO',
                        categorystyle: 'io_category',
                        contents: [
                            { kind: 'block', type: 'digital_write' },
                            { kind: 'block', type: 'digital_read' },
                            { kind: 'block', type: 'analog_read' }
                        ]
                    },
                    generator: {
                        arduino: {
                            digital_write: (_block: Blockly.Block, generator: MockGenerator) => {
                                const code = 'digitalWrite(13, HIGH);\n';
                                if (generator?._customFunctions) {
                                    const currentLoop = generator._customFunctions.loop || 'void loop() {\n}\n';
                                    if (currentLoop.includes('automatically generated empty loop')) {
                                        generator._customFunctions.loop = `void loop() {\n  ${code}}\n`;
                                    } else {
                                        generator._customFunctions.loop = currentLoop.replace('}\n', `  ${code}}\n`);
                                    }
                                }
                                return code;
                            },
                            digital_read: () => ['digitalRead(2)', 0],
                            analog_read: () => ['analogRead(A0)', 0]
                        }
                    }
                }
            }) as unknown as FrontendExtension
        );

        // First-party Time Extension
        this.addExtension(
            {
                origin: 'first-party',
                manifest: {
                    manifestVersion: 1,
                    id: 'time',
                    name: 'Time',
                    version: '1.0.0',
                    entry: './',
                    contributions: {
                        blocks: true,
                        toolbox: true,
                        generators: ['arduino']
                    }
                }
            },
            defineExtension({
                manifest: {
                    manifestVersion: 1,
                    id: 'time',
                    name: 'Time',
                    version: '1.0.0',
                    entry: './',
                    contributions: { blocks: true, toolbox: true, generators: ['arduino'] }
                },
                origin: 'first-party',
                contributes: {
                    blocks: {
                        time_delay: builtinBlockDefinitions.time_delay,
                        time_millis: builtinBlockDefinitions.time_millis
                    },
                    toolbox: {
                        kind: 'category',
                        name: 'Time',
                        categorystyle: 'time_category',
                        contents: [
                            { kind: 'block', type: 'time_delay' },
                            { kind: 'block', type: 'time_millis' }
                        ]
                    },
                    generator: {
                        arduino: {
                            time_delay: (_block: Blockly.Block, generator: MockGenerator) => {
                                const code = 'delay(1000);\n';
                                if (generator?._customFunctions) {
                                    const currentLoop = generator._customFunctions.loop || 'void loop() {\n}\n';
                                    if (currentLoop.includes('automatically generated empty loop')) {
                                        generator._customFunctions.loop = `void loop() {\n  ${code}}\n`;
                                    } else {
                                        generator._customFunctions.loop = currentLoop.replace('}\n', `  ${code}}\n`);
                                    }
                                }
                                return code;
                            },
                            time_millis: () => ['millis()', 0]
                        }
                    }
                }
            }) as unknown as FrontendExtension
        );

        // First-party Servo Extension (with Arduino Servo library dependency)
        this.addExtension(
            {
                origin: 'first-party',
                manifest: {
                    manifestVersion: 1,
                    id: 'servo',
                    name: 'Servo Motors',
                    version: '1.2.0',
                    description: 'Position and continuous rotation servo controls',
                    entry: './',
                    libraries: {
                        arduino: [{ name: 'Servo', version: '1.2.1' }]
                    },
                    contributions: {
                        blocks: true,
                        toolbox: true,
                        generators: ['arduino']
                    }
                }
            },
            defineExtension({
                manifest: {
                    manifestVersion: 1,
                    id: 'servo',
                    name: 'Servo Motors',
                    version: '1.2.0',
                    libraries: { arduino: [{ name: 'Servo', version: '1.2.1' }] },
                    entry: './',
                    contributions: { blocks: true, toolbox: true, generators: ['arduino'] }
                },
                origin: 'first-party',
                contributes: {
                    blocks: {
                        servo_attach: builtinBlockDefinitions.servo_attach,
                        servo_write: builtinBlockDefinitions.servo_write
                    },
                    toolbox: {
                        kind: 'category',
                        name: 'Servo',
                        categorystyle: 'servo_category',
                        contents: [
                            { kind: 'block', type: 'servo_attach' },
                            { kind: 'block', type: 'servo_write' }
                        ]
                    },
                    generator: {
                        arduino: {
                            servo_attach: (_block: Blockly.Block, generator: MockGenerator) => {
                                if (generator?._includes) {
                                    generator._includes.servo = '#include <Servo.h>';
                                }
                                if (generator?._definitions) {
                                    generator._definitions.servo = 'Servo myServo;';
                                }
                                if (generator?._customFunctions) {
                                    generator._customFunctions.setup = 'void setup() {\n  myServo.attach(9);\n}\n';
                                }
                                return 'myServo.attach(9);\n';
                            },
                            servo_write: (_block: Blockly.Block, generator: MockGenerator) => {
                                const code = 'myServo.write(90);\n';
                                if (generator?._customFunctions) {
                                    const currentLoop = generator._customFunctions.loop || 'void loop() {\n}\n';
                                    if (currentLoop.includes('automatically generated empty loop')) {
                                        generator._customFunctions.loop = `void loop() {\n  ${code}}\n`;
                                    } else {
                                        generator._customFunctions.loop = currentLoop.replace('}\n', `  ${code}}\n`);
                                    }
                                }
                                return code;
                            }
                        }
                    }
                }
            }) as unknown as FrontendExtension
        );
    }

    private registerIpcBindings(): void {
        // ExtensionService numeric method IDs:
        this.bridge.registerMethod(2003776415, () => this.list()); // List
        this.bridge.registerMethod(1397107374, () => this.reload()); // Reload
    }

    public async list(): Promise<VirtualExtensionCatalogEntry[]> {
        return Array.from(this.catalog.values());
    }

    public async reload(): Promise<void> {
        // Re-validates catalog and refreshes defaults if empty
        if (this.catalog.size === 0) {
            this.populateDefaults();
        }
    }

    public addExtension(entry: VirtualExtensionCatalogEntry, extensionModule: FrontendExtension): void {
        this.catalog.set(entry.manifest.id, entry);
        this.moduleMap.set(entry.manifest.id, extensionModule);
    }

    public removeExtension(id: string): void {
        this.catalog.delete(id);
        this.moduleMap.delete(id);
    }

    public getExtensionModule(id: string): FrontendExtension | undefined {
        return this.moduleMap.get(id);
    }

    public hasExtension(id: string): boolean {
        return this.catalog.has(id);
    }

    public clear(): void {
        this.catalog.clear();
        this.moduleMap.clear();
    }

    public reset(): void {
        this.clear();
        this.populateDefaults();
        this.registerIpcBindings();
    }
}
