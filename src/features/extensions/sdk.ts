import type { default as Blockly } from 'blockly';
import { ForBlock } from '@/features/extensions/generators';
import { DeviceService } from '@/features/devices/frontend/';
import { ArduinoService } from '@/features/arduino-cli/frontend';

export interface ExtensionContext {
    Blockly: typeof Blockly;
    workspace?: Blockly.WorkspaceSvg;
    services: {
        arduino: ArduinoService;
        device: DeviceService;
    };
}

export interface Extension {
    activate?: (ctx: ExtensionContext) => void | Promise<void>;
    deactivate?: (ctx: ExtensionContext) => void | Promise<void>;

    contributes: Contributions;
}

interface BlockBase {
    type: string;
    inputsInline?: boolean;
    outputShape?: number;
    nextStatement?: string | string[] | boolean | null;
    tooltip?: string;
    enableContextMenu?: boolean;
    suppressPrefixSuffix?: boolean;
    helpUrl?: string;
    extensions?: string[] | string;
    mutator?: string;
}

interface BlockArgsDefinition {
    type: string;
    name?: string;
    text?: string;
    options?: Array<[string, string]>;
    check?: string | string[];
    align?: string;
    [key: string]: unknown;
}

type StyleOrColour = { style: string | { hat?: string }; colour?: never } | { colour: string | number; style?: never } | { style?: never; colour?: never };

type Connections =
    | { output: string | string[] | boolean | null; previousStatement?: never }
    | { previousStatement: string | string[] | boolean | null; output?: never }
    | { output?: never; previousStatement?: never };

type MessageSlice<N extends number> =
    | Partial<Record<`message${N}` | `args${N}` | `lastAlign${N}` | `implicitAlign${N}`, never>>
    | (Record<`message${N}`, string> & Partial<Record<`args${N}`, BlockArgsDefinition[]>> & Partial<Record<`implicitAlign${N}` | `lastAlign${N}`, string>>);

type BlockMessages = MessageSlice<0> &
    MessageSlice<1> &
    MessageSlice<2> &
    MessageSlice<3> &
    MessageSlice<4> &
    MessageSlice<5> &
    MessageSlice<6> &
    MessageSlice<7> &
    MessageSlice<8> &
    MessageSlice<9> &
    MessageSlice<10> &
    MessageSlice<11> &
    MessageSlice<12>;

export type BlockDefinition = BlockBase & StyleOrColour & Connections & BlockMessages;

export type BlockDefinitions = Record<string, BlockDefinition>;

export type BlockDefinitionsInput = BlockDefinition[] | BlockDefinitions;

export type BlockDefinitionsFactory = (ctx: ExtensionContext) => BlockDefinitionsInput;

export type BlockContribution = BlockDefinitionsInput | BlockDefinitionsFactory;

interface Contributions {
    blocks: BlockContribution;
    toolbox: Blockly.utils.toolbox.ToolboxItemInfo;
    generator: Partial<Record<string, ForBlock>>;
}

export function defineExtension(ext: Extension) {
    return ext;
}

export function defineBlocks(blocks: BlockDefinitionsInput): BlockDefinitionsInput;
export function defineBlocks(blocks: BlockDefinitionsFactory): BlockDefinitionsFactory;
export function defineBlocks(blocks: BlockDefinitionsInput | BlockDefinitionsFactory) {
    return blocks;
}
