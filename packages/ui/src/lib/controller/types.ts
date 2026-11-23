/**
 * @fileoverview Type definitions and interfaces for the Block GUI controller layer.
 */

import type { CodingLanguage } from '@ardublocks/extensions';
import type * as Blockly from 'blockly';

/**
 * Custom dialog/interaction callback handlers passed into Blockly.
 */
export type Callbacks = {
    /**
     * Handler invoked when Blockly prompts the user for text input (e.g. creating/renaming variables).
     *
     * @param message - The prompt message shown to the user.
     * @param defaultValue - The initial/default text value.
     * @param callback - Callback receiving the confirmed string value, or null if cancelled.
     */
    promptCallback: (message: string, defaultValue: string, callback: (result: string | null) => void) => void;
};

/**
 * Callback function listener for generated code updates.
 *
 * @param code - The newly generated source code string.
 */
export type CodeListener = (code: string) => void;

/**
 * Configuration options for initializing Blockly within the BlockGui architecture.
 */
export type BlockGuiOptions = Blockly.BlocklyOptions & {
    /** Target coding language for code generators. */
    language?: CodingLanguage;
};

/**
 * Active color theme variant for the Blockly workspace UI.
 */
export type Theme = 'light' | 'dark';

/**
 * Serialized workspace JSON state representation.
 */
export type WorkspaceState = Record<string, unknown>;
