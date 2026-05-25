import type {default as Blockly} from 'blockly'
import { BlockGeneratorHandler } from '@/features/extensions/generators'
import { DeviceService } from '@/features/devices/frontend/'
import {ArduinoService} from '@/features/arduino-cli/frontend'

export interface ExtensionContext {
    Blockly: typeof Blockly
    workspace: Blockly.WorkspaceSvg
    services: {
        arduino: ArduinoService,
        device: DeviceService,
    }
}

export interface Extension {
    activate: (ctx: ExtensionContext) => void | Promise<void>;
    deactivate: (ctx: ExtensionContext) => void | Promise<void>;

    contributes: Contributions;
}

interface Contributions {
    blocks: typeof Blockly.Blocks,
    toolbox: Blockly.utils.toolbox.ToolboxItemInfo;
    generator: Record<string, Record<string, BlockGeneratorHandler>>
}

export function defineExtension(ext: Extension) {
    return ext;
}