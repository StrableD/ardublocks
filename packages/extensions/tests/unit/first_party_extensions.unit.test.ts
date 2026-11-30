import * as Blockly from 'blockly';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import servoExtension from '../../../../extensions/first-party/servo/index';
import stepperExtension from '../../../../extensions/first-party/stepper/index';
import { ExtensionRegister } from '../../src/frontend/register';
import type { CodeGenerator } from '../../src/generators';
import type { ExtensionContext } from '../../src/sdk';

describe('First-Party Extensions Activation Tests', () => {
    let mockGenerator: Partial<CodeGenerator>;
    let register: ExtensionRegister;
    let mockContext: ExtensionContext;
    let container: HTMLElement;
    let realWorkspace: Blockly.WorkspaceSvg;

    beforeEach(() => {
        container = document.createElement('div');
        document.body.appendChild(container);
        realWorkspace = Blockly.inject(container, {
            toolbox: { kind: 'categoryToolbox', contents: [] }
        });
        mockGenerator = {
            registerBlockHandlers: vi.fn(),
            clearBlockHandlers: vi.fn(),
            workspaceToCode: vi.fn().mockReturnValue('// generated code\n')
        };
        register = new ExtensionRegister({
            arduino: mockGenerator as CodeGenerator
        });

        mockContext = {
            workspace: realWorkspace,
            Blockly,
            services: {
                arduino: {
                    getVersion: vi.fn(),
                    isSerialOpen: vi.fn(),
                    listBoards: vi.fn(),
                    listInstalledDevices: vi.fn(),
                    listLibraries: vi.fn(),
                    listPlatforms: vi.fn()
                } as unknown as ExtensionContext['services']['arduino'],
                device: {
                    getDeviceByFQBN: vi.fn(),
                    listDevices: vi.fn(),
                    getCurrentDevice: vi.fn().mockReturnValue({
                        getPins: () => [
                            { pinId: 9, label: 'D9', type: ['DIGITAL', 'PWM'] },
                            { pinId: 10, label: 'D10', type: ['DIGITAL', 'PWM'] }
                        ]
                    }),
                    setCurrentDevice: vi.fn()
                } as unknown as ExtensionContext['services']['device']
            }
        };
    });

    it('successfully activates servo extension', async () => {
        register.registerExtension({
            origin: 'first-party',
            manifest: {
                manifestVersion: 1,
                id: 'servo',
                name: 'Servo',
                version: '1.0.0',
                entry: './',
                contributions: { blocks: true, toolbox: true, generators: ['arduino'] },
                libraries: { arduino: [{ name: 'Servo' }] }
            },
            ...servoExtension
        });

        await expect(register.activateExtension('servo', mockContext)).resolves.toBe(true);
        expect(register.isExtensionActive('servo')).toBe(true);

        const headlessWorkspace = new Blockly.Workspace();
        const block = headlessWorkspace.newBlock('servo_attach');
        expect(block).toBeDefined();
        expect(block.type).toBe('servo_attach');
        expect(block.getFieldValue('VAR')).toBe('myServo');
        expect(block.getFieldValue('PIN')).toBe('9');
    });

    it('successfully activates stepper extension', async () => {
        register.registerExtension({
            origin: 'first-party',
            manifest: {
                manifestVersion: 1,
                id: 'stepper',
                name: 'Stepper',
                version: '1.0.0',
                entry: './',
                contributions: { blocks: true, toolbox: true, generators: ['arduino'] },
                libraries: { arduino: [{ name: 'Stepper' }] }
            },
            ...stepperExtension
        });

        await expect(register.activateExtension('stepper', mockContext)).resolves.toBe(true);
        expect(register.isExtensionActive('stepper')).toBe(true);

        const headlessWorkspace = new Blockly.Workspace();
        const block = headlessWorkspace.newBlock('stepper_init');
        expect(block).toBeDefined();
        expect(block.type).toBe('stepper_init');
        expect(block.getFieldValue('VAR')).toBe('myStepper');
        expect(block.getFieldValue('PIN1')).toBe('9');
    });

    it('handles servo and stepper when no device is selected', async () => {
        mockContext.services.device.getCurrentDevice = vi.fn().mockReturnValue(undefined);

        register.registerExtension({
            origin: 'first-party',
            manifest: {
                manifestVersion: 1,
                id: 'servo',
                name: 'Servo',
                version: '1.0.0',
                entry: './',
                contributions: { blocks: true, toolbox: true, generators: ['arduino'] }
            },
            ...servoExtension
        });

        await register.activateExtension('servo', mockContext);
        const headlessWorkspace = new Blockly.Workspace();
        const servoBlock = headlessWorkspace.newBlock('servo_attach');
        expect(servoBlock.getFieldValue('PIN')).toBe('__no_device__');

        register.registerExtension({
            origin: 'first-party',
            manifest: {
                manifestVersion: 1,
                id: 'stepper',
                name: 'Stepper',
                version: '1.0.0',
                entry: './',
                contributions: { blocks: true, toolbox: true, generators: ['arduino'] }
            },
            ...stepperExtension
        });

        await register.activateExtension('stepper', mockContext);
        const stepperBlock = headlessWorkspace.newBlock('stepper_init');
        expect(stepperBlock.getFieldValue('PIN1')).toBe('__no_device__');
    });
});
