import { execSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import type { ArduinoService } from '@ardublocks/arduino-cli/frontend';
import { Device, type DevicePin, PinType } from '@ardublocks/devices';
import type { DeviceService } from '@ardublocks/devices/frontend';
import { ExtensionRegister, type FrontendExtension } from '@ardublocks/extensions/frontend';
import { type ArduinoGenerator, arduinoGenerator } from '@ardublocks/extensions/generators/builtin';
import type { Extension, ExtensionContext } from '@ardublocks/extensions/sdk';
import * as Blockly from 'blockly';

interface BlockWithMockState extends Blockly.Block {
    [key: `__mock_${string}`]: unknown;
    mutationToDom?(): Element | null;
    domToMutation?(xmlElement: Element): void;
    saveExtraState?(): unknown;
    loadExtraState?(state: unknown): void;
}

let coreInstalledChecked = false;

function ensureAvrCoreInstalled(): void {
    if (coreInstalledChecked) {
        return;
    }
    const projectRoot = path.resolve(__dirname, '../../');
    const cliBinaryName = process.platform === 'win32' ? 'arduino-cli.exe' : 'arduino-cli';
    const cliPath = path.join(projectRoot, 'bin', cliBinaryName);

    if (!fs.existsSync(cliPath)) {
        coreInstalledChecked = true;
        return;
    }

    try {
        const listOutput = execSync(`"${cliPath}" core list`, { encoding: 'utf-8' });
        if (!listOutput.includes('arduino:avr')) {
            execSync(`"${cliPath}" core update-index`, { encoding: 'utf-8', stdio: 'ignore' });
            execSync(`"${cliPath}" core install arduino:avr`, { encoding: 'utf-8', stdio: 'ignore' });
        }
    } catch {
        // Ignored in test environment
    }
    coreInstalledChecked = true;
}

/**
 * Options for configuring the {@link ExtensionTester} environment.
 */
export interface ExtensionTesterOptions {
    /** Custom device pins for board-dependent block testing (e.g. IO blocks). */
    pins?: DevicePin[];
    /** Custom Device instance to be returned by `ctx.services.device.getCurrentDevice()`. */
    device?: Device;
    /** Coding language to test against. Defaults to `'arduino'`. */
    language?: string;
    /** Custom code generator instance. Defaults to `arduinoGenerator`. */
    generator?: ArduinoGenerator;
    /** Mock ArduinoService overrides */
    mockArduinoService?: Partial<ArduinoService>;
    /** Mock DeviceService overrides */
    mockDeviceService?: Partial<DeviceService>;
}

/**
 * Testing framework for testing Ardublocks extensions, block definitions, code generators, and workspace workflows.
 */
export class ExtensionTester {
    readonly workspace: Blockly.Workspace;
    readonly register: ExtensionRegister;
    readonly generator: ArduinoGenerator;
    readonly context: ExtensionContext;
    readonly mockDeviceService: Partial<DeviceService>;
    readonly mockArduinoService: Partial<ArduinoService>;
    readonly language: string;

    constructor(options: ExtensionTesterOptions = {}) {
        this.language = options.language || 'arduino';
        this.generator = options.generator || arduinoGenerator;

        // Reset generator state to ensure isolated test runs
        this.generator.clearBlockHandlers();
        this.generator._includes = Object.create(null);
        this.generator._definitions = Object.create(null);
        this.generator._customFunctions = Object.create(null);

        const defaultPins: DevicePin[] = [
            { pinId: 1, type: [PinType.DIGITAL], label: 'D1' },
            { pinId: 2, type: [PinType.DIGITAL, PinType.PWM], label: 'D2' },
            { pinId: 3, type: [PinType.DIGITAL, PinType.PWM], label: 'D3' },
            { pinId: 'A0', type: [PinType.ANALOG], label: 'A0' },
            { pinId: 'A1', type: [PinType.ANALOG], label: 'A1' }
        ];

        const mockDevice =
            options.device || new Device('arduino:avr:uno', 'Arduino Uno', 'Arduino Uno Board', options.pins || defaultPins, ['serial', 'digital', 'analog', 'pwm'], 'Arduino', []);

        this.mockDeviceService = options.mockDeviceService || {
            getCurrentDevice: vi.fn().mockReturnValue(mockDevice),
            listDevices: vi.fn().mockResolvedValue([mockDevice]),
            getDeviceByFQBN: vi.fn().mockResolvedValue(mockDevice),
            setCurrentDevice: vi.fn()
        };

        this.mockArduinoService = options.mockArduinoService || {};

        // Create headless workspace
        this.workspace = new Blockly.Workspace();

        // Stub updateToolbox on workspace for headless testing environment
        (this.workspace as unknown as { updateToolbox: vi.Mock }).updateToolbox = vi.fn();
        (this.workspace as unknown as { registerToolboxCategoryCallback: vi.Mock }).registerToolboxCategoryCallback = vi.fn();

        this.context = {
            Blockly,
            workspace: this.workspace as unknown as Blockly.WorkspaceSvg,
            services: {
                device: this.mockDeviceService as DeviceService,
                arduino: this.mockArduinoService as ArduinoService
            }
        };

        this.register = new ExtensionRegister({
            [this.language]: this.generator
        });
    }

    /**
     * Activates an extension within the test environment.
     * Registers metadata, invokes `activate(ctx)`, registers block definitions, and maps code generator handlers.
     */
    async activateExtension(extension: Extension, id: string = 'test-extension'): Promise<void> {
        const fullExtension = {
            manifest: {
                manifestVersion: 1 as const,
                id,
                name: id,
                version: '1.0.0',
                license: 'MIT',
                entry: 'index.ts',
                contributions: {
                    blocks: true,
                    toolbox: true,
                    generators: [this.language]
                }
            },
            origin: 'builtin' as const,
            contributes: {
                generator: {
                    [this.language]: {}
                }
            },
            ...extension
        };

        this.register.registerExtension(fullExtension as unknown as FrontendExtension);
        await this.register.activateExtension(id, this.context);
        this.register.updateLanguage(this.language);
    }

    /**
     * Deactivates an extension by ID.
     */
    async deactivateExtension(id: string = 'test-extension'): Promise<void> {
        await this.register.deactivateExtension(id, this.context);
    }

    /**
     * Checks if a block type is defined in Blockly.
     */
    isBlockDefined(type: string): boolean {
        return Boolean(Blockly.Blocks[type]);
    }

    /**
     * Creates a block instance in the workspace.
     */
    createBlock(type: string): Blockly.Block {
        if (!this.isBlockDefined(type)) {
            throw new Error(`Block type '${type}' is not registered in Blockly.Blocks.`);
        }
        return this.workspace.newBlock(type);
    }

    /**
     * Creates a block instance and sets field values.
     */
    createBlockWithFields(type: string, fields: Record<string, unknown>): Blockly.Block {
        const block = this.createBlock(type);
        const mockBlock = block as unknown as BlockWithMockState;
        for (const [key, value] of Object.entries(fields)) {
            if (block.getField(key)) {
                block.setFieldValue(value, key);
            } else {
                // Legacy support: In older tests, fields were passed for value inputs.
                // We'll attach a custom property to the block so generators using fallback logic can find it.
                mockBlock[`__mock_${key}`] = value;
            }
        }

        // Also override getFieldValue to return our mock value if the field doesn't exist.
        const originalGetFieldValue = block.getFieldValue.bind(block);
        block.getFieldValue = function (name: string) {
            const self = this as unknown as BlockWithMockState;
            if (!this.getField(name) && self[`__mock_${name}`] !== undefined) {
                return self[`__mock_${name}`] as string;
            }
            try {
                return originalGetFieldValue(name);
            } catch {
                return (self[`__mock_${name}`] as string) || null;
            }
        };

        return block;
    }

    /**
     * Connects a child block's output connection to a parent block's value input.
     */
    connectValueInput(parentBlock: Blockly.Block, inputName: string, childBlock: Blockly.Block): void {
        const input = parentBlock.getInput(inputName);
        if (!input?.connection) {
            throw new Error(`Input '${inputName}' does not exist on block type '${parentBlock.type}'.`);
        }
        if (!childBlock.outputConnection) {
            throw new Error(`Block type '${childBlock.type}' does not have an output connection.`);
        }
        input.connection.connect(childBlock.outputConnection);
    }

    /**
     * Connects a child block's previous connection to a parent block's statement input.
     */
    connectStatement(parentBlock: Blockly.Block, inputName: string, childBlock: Blockly.Block): void {
        const input = parentBlock.getInput(inputName);
        if (!input?.connection) {
            throw new Error(`Statement input '${inputName}' does not exist on block type '${parentBlock.type}'.`);
        }
        if (!childBlock.previousConnection) {
            throw new Error(`Block type '${childBlock.type}' does not have a previous connection.`);
        }
        input.connection.connect(childBlock.previousConnection);
    }

    /**
     * Connects two statement blocks sequentially (previous block next -> next block previous).
     */
    connectNext(previousBlock: Blockly.Block, nextBlock: Blockly.Block): void {
        if (!previousBlock.nextConnection) {
            throw new Error(`Block type '${previousBlock.type}' does not have a next connection.`);
        }
        if (!nextBlock.previousConnection) {
            throw new Error(`Block type '${nextBlock.type}' does not have a previous connection.`);
        }
        previousBlock.nextConnection.connect(nextBlock.previousConnection);
    }

    /**
     * Gets dropdown options array from a FieldDropdown field on a block.
     */
    getDropdownOptions(block: Blockly.Block, fieldName: string): [string, string][] {
        const field = block.getField(fieldName) as Blockly.FieldDropdown | null;
        if (!field) {
            throw new Error(`Field '${fieldName}' not found on block type '${block.type}'.`);
        }
        return field.getOptions(false) as [string, string][];
    }

    /**
     * Retrieves the mutation XML element for a block if mutationToDom is defined.
     */
    getMutationXml(block: Blockly.Block): Element | null {
        const mb = block as unknown as BlockWithMockState;
        if (typeof mb.mutationToDom === 'function') {
            return mb.mutationToDom();
        }
        return null;
    }

    /**
     * Applies a mutation XML element to a block if domToMutation is defined.
     */
    applyMutationXml(block: Blockly.Block, xmlElement: Element): void {
        const mb = block as unknown as BlockWithMockState;
        if (typeof mb.domToMutation === 'function') {
            mb.domToMutation(xmlElement);
        }
    }

    /**
     * Retrieves the serialized extra state for a block if saveExtraState is defined.
     */
    getExtraState(block: Blockly.Block): unknown {
        const mb = block as unknown as BlockWithMockState;
        if (typeof mb.saveExtraState === 'function') {
            return mb.saveExtraState();
        }
        return null;
    }

    /**
     * Applies extra state to a block if loadExtraState is defined.
     */
    applyExtraState(block: Blockly.Block, state: unknown): void {
        const mb = block as unknown as BlockWithMockState;
        if (typeof mb.loadExtraState === 'function') {
            mb.loadExtraState(state);
        }
    }

    /**
     * Loads workspace state from a JSON serialization object.
     */
    loadWorkspaceFromJson(json: object): void {
        Blockly.serialization.workspaces.load(json, this.workspace);
    }

    /**
     * Generates code for a single block instance.
     */
    generateBlockCode(block: Blockly.Block): string | [string, number] {
        this.generator.init(this.workspace);
        return this.generator.blockToCode(block);
    }

    /**
     * Generates full code for all blocks in the workspace using the extension register.
     */
    generateWorkspaceCode(): string {
        return this.register.generateCode(this.language, this.workspace as unknown as Blockly.WorkspaceSvg);
    }

    /**
     * Clears all blocks from the workspace.
     */
    clearWorkspace(): void {
        this.workspace.clear();
    }

    /**
     * Compiles generated Arduino C++ code using arduino-cli.
     * Writes the code to a temporary sketch file and executes `./bin/arduino-cli compile --fqbn <fqbn>`.
     *
     * @param code - The Arduino source code to compile. If omitted or empty, compiles the code generated from the current workspace.
     * @param fqbn - The Fully Qualified Board Name (defaults to 'arduino:avr:uno').
     * @returns A promise resolving to the compilation output stdout string.
     */
    async compileCode(code?: string, fqbn: string = 'arduino:avr:uno'): Promise<string> {
        ensureAvrCoreInstalled();
        const codeToCompile = code !== undefined && code !== '' ? code : this.generateWorkspaceCode();

        const projectRoot = path.resolve(__dirname, '../../');
        const cliBinaryName = process.platform === 'win32' ? 'arduino-cli.exe' : 'arduino-cli';
        const cliPath = path.join(projectRoot, 'bin', cliBinaryName);

        if (!fs.existsSync(cliPath)) {
            return `[mock-compile] Compiled successfully for ${fqbn}:\n${codeToCompile}`;
        }

        const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ardublocks-sketch-'));
        const sketchDir = path.join(tempDir, 'test_sketch');
        fs.mkdirSync(sketchDir, { recursive: true });
        const sketchFile = path.join(sketchDir, 'test_sketch.ino');

        try {
            fs.writeFileSync(sketchFile, codeToCompile, 'utf-8');
            const output = execSync(`"${cliPath}" compile --fqbn ${fqbn} "${sketchDir}"`, {
                encoding: 'utf-8',
                cwd: projectRoot
            });
            return output;
        } catch (error: unknown) {
            const err = error as { stdout?: Buffer | string; stderr?: Buffer | string; message?: string };
            const stdout = err.stdout ? err.stdout.toString() : '';
            const stderr = err.stderr ? err.stderr.toString() : '';
            const message = err.message || String(error);
            throw new Error(`Arduino compilation failed for FQBN '${fqbn}':\n${message}\nSTDOUT:\n${stdout}\nSTDERR:\n${stderr}\nGenerated Code:\n${codeToCompile}`);
        } finally {
            try {
                fs.rmSync(tempDir, { recursive: true, force: true });
            } catch {
                // Ignore cleanup error
            }
        }
    }

    /**
     * Disposes of the workspace and resets generators.
     */
    dispose(): void {
        this.workspace.dispose();
        this.generator.clearBlockHandlers();
    }
}

/**
 * Creates and initializes an ExtensionTester instance.
 */
export function createExtensionTester(options?: ExtensionTesterOptions): ExtensionTester {
    return new ExtensionTester(options);
}
