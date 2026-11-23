import { arduinoGenerator } from '@ardublocks/extensions/generators/builtin';
import * as Blockly from 'blockly';

export interface BlockDescriptor {
    type: string;
    fields?: Record<string, string | number | boolean>;
    inputs?: Record<string, BlockDescriptor>;
    next?: BlockDescriptor;
}

interface WorkspaceWithToolbox extends Blockly.Workspace {
    updateToolbox?(toolboxDef: unknown): void;
    toolbox_?: unknown;
    getToolbox?(): unknown;
}

/**
 * Headless Blockly workspace helper for testing block generation and workspace interactions.
 */
export class VirtualWorkspace {
    private workspace: Blockly.Workspace;
    private toolboxState: unknown = null;

    constructor() {
        this.workspace = new Blockly.Workspace();
        this.enhanceWorkspaceWithToolboxMethods(this.workspace);
    }

    private enhanceWorkspaceWithToolboxMethods(ws: Blockly.Workspace): void {
        const self = this;
        const target = ws as unknown as WorkspaceWithToolbox;
        target.updateToolbox = function (toolboxDef: unknown) {
            self.toolboxState = toolboxDef;
            this.toolbox_ = toolboxDef;
        };
        target.getToolbox = () => self.toolboxState;
    }

    public getWorkspace(): Blockly.Workspace {
        return this.workspace;
    }

    public getToolboxState(): unknown {
        return this.toolboxState;
    }

    /**
     * Adds a new block to the workspace by type.
     */
    public newBlock(type: string): Blockly.Block {
        const block = this.workspace.newBlock(type);
        block.initSvg?.();
        return block;
    }

    /**
     * Creates and connects a hierarchy of blocks.
     */
    public createBlockTree(rootDescriptor: BlockDescriptor): Blockly.Block {
        const root = this.newBlock(rootDescriptor.type);

        if (rootDescriptor.fields) {
            for (const [fieldName, val] of Object.entries(rootDescriptor.fields)) {
                root.setFieldValue(String(val), fieldName);
            }
        }

        if (rootDescriptor.inputs) {
            for (const [inputName, inputDesc] of Object.entries(rootDescriptor.inputs)) {
                const child = this.createBlockTree(inputDesc);
                const input = root.getInput(inputName);
                if (input?.connection && child.outputConnection) {
                    input.connection.connect(child.outputConnection);
                }
            }
        }

        if (rootDescriptor.next) {
            const nextBlock = this.createBlockTree(rootDescriptor.next);
            if (root.nextConnection && nextBlock.previousConnection) {
                root.nextConnection.connect(nextBlock.previousConnection);
            }
        }

        return root;
    }

    /**
     * Generates Arduino C++ code from current workspace blocks.
     */
    public generateArduinoCode(): string {
        return arduinoGenerator.workspaceToCode(this.workspace as unknown as Blockly.WorkspaceSvg);
    }

    /**
     * Clears all blocks from workspace.
     */
    public clear(): void {
        this.workspace.clear();
        this.toolboxState = null;
    }

    /**
     * Disposes the workspace.
     */
    public dispose(): void {
        this.workspace.dispose();
    }
}
