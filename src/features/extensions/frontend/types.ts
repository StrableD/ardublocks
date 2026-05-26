import type { ExtensionCatalogEntry } from '../manifest';
import { BlockDefinitionsInput, Extension } from '../sdk';

/** The type for a Blockly block definition. */
export type BlockCollection = BlockDefinitionsInput;

export type BlockDefinition = BlockCollection;

export type FrontendExtensionMetadata = ExtensionCatalogEntry;

/**
 * Built-in extension bundle loaded by the app.
 */
export type FrontendExtension = FrontendExtensionMetadata & Extension;
