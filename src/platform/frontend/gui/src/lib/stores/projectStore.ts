import type { Device } from '@/contracts/types/Devices';
import { writable } from 'svelte/store';

/**
 * Store that tracks the title of the current project.
 */
export const projectTitle = writable<string>('Untitled Project');

/**
 * Store that keeps track of the selected programming language in the GUI.
 */
export const selectedLanguage = writable<string | undefined>(undefined);

/**
 * Store that contains the currently selected hardware device.
 */
export const selectedDevice = writable<Device | undefined>(undefined);

/**
 * Store for the currently selected communication port (e.g., serial port).
 */
export const selectedPort = writable<string | undefined>(undefined);