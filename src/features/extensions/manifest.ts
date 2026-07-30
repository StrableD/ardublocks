export type CodingLanguage = 'arduino';

/**
 * Author metadata shown in extension listings.
 */
export interface ExtensionAuthor {
    name: string;
    email?: string;
    url?: string;
}

export interface ExtensionContribution {
    blocks: boolean;
    toolbox: boolean;
    generators: CodingLanguage[];
}

type ExtensionEntryPoint = string;

type ExtensionLibraryDependency = {
    name: string;
    version?: string;
};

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
    libraries?: Record<string, ExtensionLibraryDependency[]>;
    entry: ExtensionEntryPoint;
    contributions: ExtensionContribution;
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
    manifestPath: string;
    manifest: ExtensionManifest;
}

/**
 * Public extension catalog entry returned by backend APIs.
 */
export type ExtensionCatalogEntry = Pick<CatalogExtension, 'origin' | 'manifest'>;
