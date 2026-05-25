import type {default as Blockly} from 'blockly'
import { BlockGeneratorHandler } from '@/features/extensions/generators'
import { ExtensionRuntime } from './frontend'

export interface ExtensionContext {
    Blockly: typeof Blockly
    workspace: Blockly.WorkspaceSvg
    runtime: ExtensionRuntime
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