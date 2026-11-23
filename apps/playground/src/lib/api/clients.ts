import { ArduinoRuntime, type ArduinoService } from '@ardublocks/arduino-cli/frontend';
import type { DeviceService } from '@ardublocks/devices/frontend';
import { ExtensionRuntime } from '@ardublocks/extensions/frontend';
import { arduinoGenerator } from '@ardublocks/extensions/generators/builtin';
import type * as Blockly from 'blockly';
import { Events } from 'blockly';

const extension = new ExtensionRuntime();
const arduino = new ArduinoRuntime();
let currentWorkspace: Blockly.WorkspaceSvg | undefined;
type CodeListener = (code: string) => void;
const listeners: CodeListener[] = [];

export function init(workspace: Blockly.WorkspaceSvg) {
    currentWorkspace = workspace;

    currentWorkspace.addChangeListener((e: Blockly.Events.Abstract) => {
        if (e.isUiEvent || e.type === Events.FINISHED_LOADING || currentWorkspace?.isDragging()) {
            return;
        }
        updateCode();
    });
    extension.init({
        generators: {
            arduino: arduinoGenerator
        },
        services: {
            arduino: {} as unknown as ArduinoService,
            device: {} as unknown as DeviceService
        }
    });
}

export const listExtensions = () => {
    return extension.listExtensionMetadata();
};

export const installExtension = async (id: string) => {
    if (currentWorkspace === undefined) {
        return;
    }
    await extension.loadExtension(id);
    return await extension.activateExtension(id, currentWorkspace);
};

export const uninstallExtension = async (id: string) => {
    if (currentWorkspace === undefined) {
        return;
    }
    await extension.deactivateExtension(id, currentWorkspace);
    return await extension.unloadExtension(id);
};

export const addListener = (listener: CodeListener) => listeners.push(listener);

function updateCode() {
    if (currentWorkspace === undefined) {
        return;
    }
    const code = extension.generateCode(currentWorkspace);
    listeners.forEach(listener => {
        listener(code);
    });
}

export const compile = (code: string, fqbn: string) => {
    return arduino.compileCode(code, { fqbn });
};
