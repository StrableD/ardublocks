import type { ArduinoService } from '@ardublocks/arduino-cli/frontend';
import type { DeviceService } from '@ardublocks/devices/frontend';
import type { default as Blockly } from 'blockly';
import type { ForBlock } from './generators';

export { PinType, type DevicePin } from '@ardublocks/devices';

/**
 * Execution context provided to an extension upon activation.
 * Gives access to the Blockly core library, active SVG workspace, and client services.
 */
export interface ExtensionContext {
    /** The Blockly namespace and API. */
    Blockly: typeof Blockly;
    /** The active Blockly SVG workspace instance. */
    workspace?: Blockly.WorkspaceSvg;
    /** Frontend services available to extensions. */
    services: {
        /** Arduino CLI and compilation/upload service. */
        arduino: ArduinoService;
        /** Device catalog and active hardware service. */
        device: DeviceService;
    };
}

/**
 * Interface that all Ardublocks extensions must implement.
 */
export interface Extension {
    /**
     * Optional lifecycle hook invoked when the extension is activated in the frontend workspace.
     * @param ctx - The extension runtime context.
     */
    activate?: (ctx: ExtensionContext) => void | Promise<void>;
    /**
     * Optional lifecycle hook invoked when the extension is deactivated or unloaded.
     * @param ctx - The extension runtime context.
     */
    deactivate?: (ctx: ExtensionContext) => void | Promise<void>;

    /** Static contributions provided by this extension (blocks, toolbox categories, code generators). */
    contributes: Contributions;
}

/**
 * Base properties for defining a Blockly block in JSON format.
 */
export interface BlockBase {
    /** Unique block type name identifier. */
    type: string;
    /** Whether inputs should be laid out inline rather than externally. */
    inputsInline?: boolean;
    /** Numeric output shape identifier. */
    outputShape?: number;
    /** Next statement connection configuration. */
    nextStatement?: string | string[] | boolean | null;
    /** Tooltip text or translation key. */
    tooltip?: string;
    /** Whether context menu options are enabled on this block. */
    enableContextMenu?: boolean;
    /** Whether to suppress automated prefix and suffix additions. */
    suppressPrefixSuffix?: boolean;
    /** Online documentation / help URL for this block. */
    helpUrl?: string;
    /** Extension names to apply to this block definition. */
    extensions?: string[] | string;
    /** Mutator name to attach to this block. */
    mutator?: string;
}

/**
 * Field or argument descriptor within a Blockly message string (e.g. `%1`, `%2`).
 */
export interface BlockArgsDefinition {
    /** Argument type (e.g. `input_value`, `input_statement`, `field_dropdown`, `field_input`). */
    type: string;
    /** Parameter name identifier. */
    name?: string;
    /** Label text displayed in the block. */
    text?: string;
    /** Options array for dropdown fields. */
    options?: Array<[string, string]>;
    /** Type check constraint for inputs. */
    check?: string | string[];
    /** Alignment of the argument (`LEFT`, `RIGHT`, `CENTRE`). */
    align?: string;
    [key: string]: unknown;
}

/** Styling or color options for a Blockly block definition. */
export type StyleOrColour = { style: string | { hat?: string }; colour?: never } | { colour: string | number; style?: never } | { style?: never; colour?: never };

/** Connection configuration for block top/bottom and output connections. */
export type Connections =
    | { output: string | string[] | boolean | null; previousStatement?: never }
    | { previousStatement: string | string[] | boolean | null; output?: never }
    | { output?: never; previousStatement?: never };

/** Helper type for indexing block message lines (`message0`, `args0`, etc.). */
export type MessageSlice<N extends number> =
    | Partial<Record<`message${N}` | `args${N}` | `lastAlign${N}` | `implicitAlign${N}`, never>>
    | (Record<`message${N}`, string> & Partial<Record<`args${N}`, BlockArgsDefinition[]>> & Partial<Record<`implicitAlign${N}` | `lastAlign${N}`, string>>);

/** Union of indexed message lines supported by Blockly JSON definition format. */
export type BlockMessages = MessageSlice<0> &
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

/**
 * Complete JSON schema definition for a custom Blockly block.
 */
export type BlockDefinition = BlockBase & StyleOrColour & Connections & BlockMessages;

/** Map of block definitions keyed by block type identifier. */
export type BlockDefinitions = Record<string, BlockDefinition>;

/** Block definitions represented either as an array or a keyed record. */
export type BlockDefinitionsInput = BlockDefinition[] | BlockDefinitions;

/** Dynamic block definition factory receiving an {@link ExtensionContext}. */
export type BlockDefinitionsFactory = (ctx: ExtensionContext) => BlockDefinitionsInput;

/** Block contribution type: either static definitions or a dynamic factory. */
export type BlockContribution = BlockDefinitionsInput | BlockDefinitionsFactory;

/**
 * Bundle of contributions provided by an extension.
 */
export interface Contributions {
    /** Block definitions or factory function. */
    blocks: BlockContribution;
    /** Blockly toolbox definition / category structure. */
    toolbox: Blockly.utils.toolbox.ToolboxItemInfo;
    /** Generator handlers for target languages (e.g. `arduino`). */
    generator: Partial<Record<string, ForBlock>>;
    /** Localization message strings keyed by locale tag (e.g. 'en', 'de') and message ID. */
    messages?: Record<string, Record<string, string>>;
}

/**
 * Identity helper for defining an {@link Extension} with full TypeScript type safety and autocompletion.
 *
 * @param ext - The extension definition object.
 * @returns The exact same extension object.
 */
export function defineExtension(ext: Extension): Extension {
    return ext;
}

/**
 * Identity helper for defining static block definitions.
 *
 * @param blocks - Block definitions array or record.
 * @returns The block definitions input.
 */
export function defineBlocks(blocks: BlockDefinitionsInput): BlockDefinitionsInput;
/**
 * Identity helper for defining a dynamic block definitions factory.
 *
 * @param blocks - Factory function returning block definitions.
 * @returns The block definitions factory function.
 */
export function defineBlocks(blocks: BlockDefinitionsFactory): BlockDefinitionsFactory;
export function defineBlocks(blocks: BlockDefinitionsInput | BlockDefinitionsFactory) {
    return blocks;
}

