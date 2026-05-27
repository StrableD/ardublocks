import type { ExtensionCatalogEntry } from '../manifest';
import { Extension } from '../sdk';

/** The type for a Blockly block definition. */
export type FrontendExtensionMetadata = ExtensionCatalogEntry;

/**
 * Built-in extension bundle loaded by the app.
 */
export type FrontendExtension = FrontendExtensionMetadata & Extension;
