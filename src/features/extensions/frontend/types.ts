import type * as Blockly from 'blockly/core';
import type { ExtensionCatalogEntry, ExtensionContribution } from '../manifest';
import { Extension } from '../sdk';

/** The type for a Blockly block definition. */
export type BlockDefinition = typeof Blockly.Blocks;

export type FrontendExtensionMetadata = ExtensionCatalogEntry;

/**
 * Built-in extension bundle loaded by the app.
 */
export type FrontendExtension = FrontendExtensionMetadata & Extension;
