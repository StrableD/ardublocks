/**
 * Manifest contracts for Ardublocks block extensions.
 */
export interface ExtensionBlockDescriptor {
    /** Unique Blockly block type. */
    type: string;
    /** Programming languages this block can generate. */
    supportedLanguages: string[];
}

/**
 * Declares a language runtime binding used by an extension.
 */
export interface ExtensionLanguageDescriptor {
    /** Language key, for example "arduino". */
    name: string;
    /** Generator key used for diagnostics and capability checks. */
    codeGenerator: string;
}

/**
 * Author metadata shown in extension listings.
 */
export interface ExtensionAuthor {
    name: string;
    email?: string;
    url?: string;
}

/**
 * Manifest v1 for extensions.
 */
export interface ExtensionManifestV1 {
    manifestVersion: 1;
    id: string;
    name: string;
    version: string;
    license: string;
    description?: string;
    authors?: ExtensionAuthor[];
    repository?: string;
    blocks: ExtensionBlockDescriptor[];
    programmingLanguages: ExtensionLanguageDescriptor[];
}

/**
 * Current manifest union. Kept as union for forward compatible parsing.
 */
export type ExtensionManifest = ExtensionManifestV1;

/**
 * Where an extension was discovered.
 */
export type ExtensionOrigin = 'builtin' | 'first-party' | 'third-party';

/**
 * Extension metadata as seen by the backend catalog.
 */
export interface CatalogExtension {
    origin: ExtensionOrigin;
    rootPath: string;
    manifestPath?: string;
    manifest: ExtensionManifest;
}

/**
 * Public extension catalog entry returned by backend APIs.
 */
export type ExtensionCatalogEntry = Pick<CatalogExtension, 'origin' | 'manifest'>;
