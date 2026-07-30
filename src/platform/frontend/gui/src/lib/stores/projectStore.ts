import type { Device } from '@/contracts/types/Devices';
import { writable } from 'svelte/store';

export const projectTitle = writable<string>('Untitled Project');

export const selectedLanguage = writable<string | undefined>(undefined);

export const selectedDevice = writable<Device | undefined>(undefined);
export const selectedPort = writable<string | undefined>(undefined);