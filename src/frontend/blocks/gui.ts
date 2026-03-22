import * as Blockly from 'blockly/core';
import { registerToolbox, toolbox } from './toolbox';
import { theme } from './theme';
import { load, save } from './serialization';
import { Generators } from '@/frontend/blocks';
import { GuiCodeGenerator } from './generators';
import { defineBlocks } from './blocks';

type Callbacks = {
    promptCallback: (message: string, defaultValue: string, callback: (result: string | null) => void) => void;
};

type BlockGuiOptions = Blockly.BlocklyOptions &
    Partial<Callbacks> & {
        language?: string;
    };

const codeGenerators: { [language: string]: GuiCodeGenerator } = {
    arduino: Generators.Arduino,
    // Add more languages and their corresponding code generators here
};

export class BlockGui {
    private static instance: BlockGui | null = null;
    private workspace: Blockly.WorkspaceSvg;
    private codeElement: HTMLElement;
    private codeGenerator: GuiCodeGenerator;

    private constructor(workspace: Blockly.WorkspaceSvg, codeElement: HTMLElement, language?: string) {
        this.workspace = workspace;
        this.codeElement = codeElement;
        this.codeGenerator = language && codeGenerators[language] ? codeGenerators[language] : codeGenerators['arduino'];
        defineBlocks(language);
        registerToolbox(this.workspace, language);

        load(this.workspace);
        this.updateCode();

        this.workspace.addChangeListener((e: Blockly.Events.Abstract) => {
            if (e.isUiEvent) return;
            save(this.workspace);
        });

        this.workspace.addChangeListener((e: Blockly.Events.Abstract) => {
            if (e.isUiEvent || e.type === Blockly.Events.FINISHED_LOADING || this.workspace.isDragging()) return;
            this.updateCode();
        });
    }

    private updateCode() {
        const code = this.codeGenerator.workspaceToCode(this.workspace); //TODO: Implement some way to get the blocks to warn the user about (for Arduino mostly those not attached to a loop, setup or function block)
        this.codeElement.textContent = code;
        // if (warnings) {
        //     console.warn('Code generation warnings:', warnings);
        // }
    }

    public changeLanguage(language: string) {
        defineBlocks(language);
        registerToolbox(this.workspace, language);
        if (!codeGenerators[language]) {
            throw new Error(`No code generator found for language: ${language}`);
        }
        this.codeGenerator = codeGenerators[language];
        this.updateCode();
    }

    public static init(workspaceElement: HTMLElement, codeElement: HTMLElement, options?: BlockGuiOptions): BlockGui {
        if (this.instance) {
            return this.instance;
        }
        if (options?.promptCallback) {
            Blockly.dialog.setPrompt(options.promptCallback);
        }
        const workspace = Blockly.inject(workspaceElement, {
            toolbox: toolbox,
            renderer: 'zelos',
            theme: theme,
            media: 'media/',
            sounds: true,
            ...options
        });
        this.instance = new BlockGui(workspace, codeElement, options?.language);
        return this.instance;
    }
}
