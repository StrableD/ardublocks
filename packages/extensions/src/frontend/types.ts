import type { ExtensionCatalogEntry } from '../manifest';
import type { Extension } from '../sdk';

/**
 * Frontend representation of extension metadata retrieved from the catalog.
 */
export type FrontendExtensionMetadata = ExtensionCatalogEntry;

/**
 * Fully instantiated frontend extension combining its catalog metadata and runtime code contributions.
 */
export type FrontendExtension = FrontendExtensionMetadata & Extension;

