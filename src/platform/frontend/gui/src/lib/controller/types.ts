import type { CodingLanguage } from '@/features';
import * as Blockly from 'blockly';

/**
 * Callbacks object containing functions used to interface with UI prompts.
 */
export type Callbacks = {
    /**
     * Callback used to trigger a prompt dialog.
     * @param message - The message to display.
     * @param defaultValue - The default input value.
     * @param callback - The function to call with the result or null if cancelled.
     */
    promptCallback: (message: string, defaultValue: string, callback: (result: string | null) => void) => void;
};

/**
 * A listener callback that receives generated code.
 */
export type CodeListener = (code: string) => void;

/**
 * Options for configuring the Blockly GUI.
 */
export type BlockGuiOptions = Blockly.BlocklyOptions & {
    /**
     * The programming language to use.
     */
    language?: CodingLanguage;
};

/**
 * Available themes for the application.
 */
export type Theme = 'light' | 'dark';

/**
 * Represents the serialized state of a Blockly workspace.
 */
export type WorkspaceState = Record<string, unknown>
