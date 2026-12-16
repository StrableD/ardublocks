import { ArduinoRuntime, type ArduinoService } from '@ardublocks/arduino-cli/frontend';
import { DeviceRuntime, type DeviceService } from '@ardublocks/devices/frontend';
import { ExtensionRuntime } from '@ardublocks/extensions/frontend';
import { arduinoGenerator } from '@ardublocks/extensions/generators/builtin';
import * as Blockly from 'blockly';
import { Events } from 'blockly';

const extension = new ExtensionRuntime();
const arduino = new ArduinoRuntime();
const device = new DeviceRuntime();
let currentWorkspace: Blockly.WorkspaceSvg | undefined;
type CodeListener = (code: string) => void;
const listeners: CodeListener[] = [];

export async function init(workspace: Blockly.WorkspaceSvg) {
    currentWorkspace = workspace;

    currentWorkspace.addChangeListener((e: Blockly.Events.Abstract) => {
        if (e.isUiEvent || e.type === Events.FINISHED_LOADING || currentWorkspace?.isDragging()) {
            return;
        }
        updateCode();
    });

    await arduino.init({});
    await device.init({});

    const arduinoService: ArduinoService = {
        getVersion: arduino.getVersion.bind(arduino),
        isSerialOpen: arduino.isSerialOpen.bind(arduino),
        listBoards: arduino.listBoards.bind(arduino),
        listInstalledDevices: arduino.listInstalledDevices.bind(arduino),
        listLibraries: arduino.listLibraries.bind(arduino),
        listPlatforms: arduino.listPlatforms.bind(arduino)
    };

    const deviceService: DeviceService = {
        getDeviceByFQBN: device.getDeviceByFqbn.bind(device),
        listDevices: device.listDevices.bind(device),
        getCurrentDevice: device.getCurrentDevice.bind(device),
        setCurrentDevice: device.setCurrentDevice.bind(device)
    };

    await extension.init({
        generators: {
            arduino: arduinoGenerator
        },
        services: {
            arduino: arduinoService,
            device: deviceService
        },
        blockly: Blockly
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
    await extension.activateExtension(id, currentWorkspace);
};

export const uninstallExtension = async (id: string) => {
    if (currentWorkspace === undefined) {
        return;
    }
    await extension.deactivateExtension(id, currentWorkspace);
    await extension.unloadExtension(id);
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
    return arduino.compileCode(code, { fqbn, name: fqbn });
};
