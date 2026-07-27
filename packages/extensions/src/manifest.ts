/** Supported code generation target languages for extensions. */
export type CodingLanguage = 'arduino';

/**
 * Author metadata shown in extension listings.
 */
export interface ExtensionAuthor {
    /** The author's full name or handle. */
    name: string;
    /** Optional contact email address for the author. */
    email?: string;
    /** Optional website or portfolio URL. */
    url?: string;
}

/**
 * Declaration of capabilities contributed by an extension.
 */
export interface ExtensionContribution {
    /** Whether the extension provides custom Blockly block definitions. */
    blocks: boolean;
    /** Whether the extension contributes categories or items to the Blockly toolbox. */
    toolbox: boolean;
    /** List of target programming languages for which code generator handlers are provided. */
    generators: CodingLanguage[];
}

/** Relative path to the extension's JavaScript entry point bundle. */
export type ExtensionEntryPoint = string;

/**
 * Dependency declaration for an external Arduino C/C++ library required by this extension.
 */
export type ExtensionLibraryDependency = {
    /** Arduino library name (e.g. `Wire`, `Servo`, `Adafruit NeoPixel`). */
    name: string;
    /** Optional version constraint for the required library. */
    version?: string;
};

/**
 * Manifest v1 definition for extensions.
 */
export interface ExtensionManifestV1 {
    /** Version of the manifest specification format. Must be 1. */
    manifestVersion: 1;
    /** Unique identifier for the extension (e.g., `ardublocks.builtin.math`). */
    id: string;
    /** Human-readable display name of the extension. */
    name: string;
    /** SemVer version string of the extension. */
    version: string;
    /** SPDX license identifier (e.g. `Apache-2.0`, `MIT`). */
    license: string;
    /** Optional brief description of the extension functionality. */
    description?: string;
    /** List of authors/contributors who developed the extension. */
    authors?: ExtensionAuthor[];
    /** Source code repository URL. */
    repository?: string;
    /** External library dependencies grouped by target language/platform. */
    libraries?: Record<string, ExtensionLibraryDependency[]>;
    /** Relative path to the entry file (e.g. `index.ts` or `index.js`). */
    entry: ExtensionEntryPoint;
    /** Summary of feature contributions made by this extension. */
    contributions: ExtensionContribution;
}

/**
 * Current manifest union type. Kept as union for forward compatible parsing.
 */
export type ExtensionManifest = ExtensionManifestV1;

/**
 * Source origin where an extension was discovered:
 * - `builtin`: shipped with the core distribution
 * - `first-party`: official additional packages
 * - `third-party`: installed by user or community
 */
export type ExtensionOrigin = 'builtin' | 'first-party' | 'third-party';

/**
 * Internal extension metadata representation as resolved by the backend catalog.
 */
export interface CatalogExtension {
    /** Origin classification of the extension. */
    origin: ExtensionOrigin;
    /** Absolute filesystem directory path containing the extension package. */
    rootPath: string;
    /** Absolute filesystem path to the `manifest.json` file. */
    manifestPath: string;
    /** Parsed manifest contents. */
    manifest: ExtensionManifest;
}

/**
 * Public extension catalog entry exposed over API endpoints to the frontend.
 */
export type ExtensionCatalogEntry = Pick<CatalogExtension, 'origin' | 'manifest'>;

