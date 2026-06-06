import * as Blockly from 'blockly/core';

/**
 * Serializes the given Blockly workspace to a JSON string.
 * @param workspace - Blockly workspace to serialize.
 * @returns The JSON string representing the workspace state.
 */
export const saveToString = function (workspace: Blockly.Workspace): string {
    return JSON.stringify(Blockly.serialization.workspaces.save(workspace));
};

/**
 * Loads the workspace state from a JSON string.
 * @param data - JSON string representing the workspace state to load.
 * @param workspace - Blockly workspace to load into.
 */
export const loadFromString = function (data: string, workspace: Blockly.Workspace) {
    // Don't emit events during loading.
    Blockly.Events.disable();
    try {
        Blockly.serialization.workspaces.load(JSON.parse(data), workspace, undefined);
    } finally {
        Blockly.Events.enable();
    }
};

const storageKey = 'mainWorkspace';

/**
 * Saves the state of the workspace to browser's local storage.
 * @param workspace - Blockly workspace to save.
 */
export const saveToLocalStorage = function (workspace: Blockly.Workspace) {
    window.localStorage?.setItem(storageKey, saveToString(workspace));
};

/**
 * Loads saved state from local storage into the given workspace.
 * @param workspace - Blockly workspace to load into.
 */
export const loadFromLocalStorage = function (workspace: Blockly.Workspace) {
    const data = window.localStorage?.getItem(storageKey);
    if (!data) return;
    loadFromString(data, workspace);
};
