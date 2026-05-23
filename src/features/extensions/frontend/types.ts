import type * as Blockly from 'blockly/core';
import type { ExtensionManifest } from '@/features/extensions/manifest';
import type { BlockGeneratorHandler } from '@/features/generators';

/** The type for a Blockly block definition. */
export type BlockDefinition = typeof Blockly.Blocks;

/**
 * Runtime contribution payload exposed by a frontend extension module.
 */
export interface FrontendExtensionContribution {
    /** Block definitions keyed by block type. */
    blockDefinitions?: Record<string, BlockDefinition>;
    /** Toolbox category additions for matching language. */
    toolboxCategories?: Blockly.utils.toolbox.ToolboxItemInfo[];
    /** Generator handlers grouped by language. */
    generatorHandlers?: Record<string, Record<string, BlockGeneratorHandler>>;
}

/**
 * Built-in extension bundle loaded by the app.
 */
export interface FrontendExtension {
    manifest: ExtensionManifest;
    contribution: FrontendExtensionContribution;
}
