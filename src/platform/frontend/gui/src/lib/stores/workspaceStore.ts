import { writable } from 'svelte/store';

export const workspaceNode = writable<HTMLElement | null>(null);