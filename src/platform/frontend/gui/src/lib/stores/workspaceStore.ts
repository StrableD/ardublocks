import { writable } from 'svelte/store';

/**
 * Store that holds a reference to the main workspace HTML element.
 * Useful for mounting Blockly or measuring dimensions.
 */
export const workspaceNode = writable<HTMLElement | null>(null);