import { writable } from 'svelte/store';

/**
 * Store that holds a reference to the DOM element containing the Blockly workspace.
 */
export const workspaceNode = writable<HTMLElement | null>(null);
