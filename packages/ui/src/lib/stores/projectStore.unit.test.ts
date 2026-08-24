import { describe, it, expect, beforeEach } from 'vitest';
import { get } from 'svelte/store';
import { projectTitle, selectedLanguage, selectedDevice, selectedPort } from './projectStore';
import { Device } from '../../../../devices/src/types';



describe('projectStore Unit Tests', () => {
    beforeEach(() => {
        projectTitle.set('Untitled Project');
        selectedLanguage.set(undefined);
        selectedDevice.set(undefined);
        selectedPort.set(undefined);
    });

    describe('projectTitle Store', () => {
        it('has default value of "Untitled Project"', () => {
            expect(get(projectTitle)).toBe('Untitled Project');
        });

        it('updates projectTitle and notifies subscribers', () => {
            const values: string[] = [];
            const unsubscribe = projectTitle.subscribe(val => values.push(val));

            projectTitle.set('Blink LED Project');
            projectTitle.set('Smart Garden');

            unsubscribe();

            expect(values).toEqual(['Untitled Project', 'Blink LED Project', 'Smart Garden']);
            expect(get(projectTitle)).toBe('Smart Garden');
        });

        it('handles empty string project title', () => {
            projectTitle.set('');
            expect(get(projectTitle)).toBe('');
        });
    });

    describe('selectedLanguage Store', () => {
        it('defaults to undefined', () => {
            expect(get(selectedLanguage)).toBeUndefined();
        });

        it('updates language selection', () => {
            selectedLanguage.set('arduino');
            expect(get(selectedLanguage)).toBe('arduino');

            selectedLanguage.set('cpp');
            expect(get(selectedLanguage)).toBe('cpp');

            selectedLanguage.set(undefined);
            expect(get(selectedLanguage)).toBeUndefined();
        });
    });

    describe('selectedDevice Store', () => {
        it('defaults to undefined', () => {
            expect(get(selectedDevice)).toBeUndefined();
        });

        it('stores Device instance', () => {
            const mockDevice = Device.fromJson({
                fqbn: 'arduino:avr:uno',
                name: 'Arduino Uno',
                description: 'Classic Uno board',
                manufacturer: 'Arduino',
                pins: [],
                capabilities: [],
                vendors: []
            });

            selectedDevice.set(mockDevice);

            const current = get(selectedDevice);
            expect(current).toBeDefined();
            expect(current?.getFQBN()).toBe('arduino:avr:uno');
            expect(current?.getName()).toBe('Arduino Uno');
        });

        it('clears device selection back to undefined', () => {
            const mockDevice = Device.fromJson({
                fqbn: 'arduino:avr:nano',
                name: 'Arduino Nano',
                description: 'Nano board',
                manufacturer: 'Arduino',
                pins: [],
                capabilities: [],
                vendors: []
            });

            selectedDevice.set(mockDevice);
            expect(get(selectedDevice)).toBeDefined();

            selectedDevice.set(undefined);
            expect(get(selectedDevice)).toBeUndefined();
        });
    });

    describe('selectedPort Store', () => {
        it('defaults to undefined', () => {
            expect(get(selectedPort)).toBeUndefined();
        });

        it('updates port string and clears', () => {
            selectedPort.set('/dev/ttyUSB0');
            expect(get(selectedPort)).toBe('/dev/ttyUSB0');

            selectedPort.set('COM3');
            expect(get(selectedPort)).toBe('COM3');

            selectedPort.set(undefined);
            expect(get(selectedPort)).toBeUndefined();
        });
    });
});
