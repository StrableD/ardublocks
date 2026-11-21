/**
 * @fileoverview Svelte stores managing current project state, including project title, selected programming language, target device, and serial port.
 */

import type { Device } from '@ardublocks/devices';
import { writable } from 'svelte/store';

/**
 * Store for the current project's title.
 */
export const projectTitle = writable<string>('Untitled Project');

/**
 * Store for the currently selected coding language in the project.
 */
export const selectedLanguage = writable<string | undefined>(undefined);

/**
 * Store for the selected hardware device.
 */
export const selectedDevice = writable<Device | undefined>(undefined);

/**
 * Store for the selected serial port associated with the device.
 */
export const selectedPort = writable<string | undefined>(undefined);
