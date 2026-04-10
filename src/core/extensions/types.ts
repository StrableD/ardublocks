import { LanguageId } from '../languages';

/**
 * Defines the structure of an extension object for the extension system.
 * Each extension must provide a manifest with metadata.
 */
export type Extension = {
    manifest: ExtensionManifest;
    activate: () => Promise<void>;
    deactivate: () => Promise<void>;
};

/**
 * Defines the structure of the extension manifest.
 * This is based on the manifest structure defined in the specification.
 */
export interface ExtensionManifest {
    /** The version of the manifest format. */
    manifestVersion: 1;
    /** A unique identifier for the extension. */
    id: string;
    /** The name of the extension. */
    name: string;
    /** The version of the extension. */
    version: string;
    /** A description of the extension. */
    description?: string;
    /** The authors of the extension. @see Author */
    authors?: Author[];
    /** The repository URL for the extension. */
    repository?: string;
    /** The license under which the extension is distributed. */
    license: string;
    /** An array of block metadata for the extension. @see BlockMetadata */
    blocks: BlockMetadata[];
    /** An array of programming languages supported by the extension. @see ProgrammingLanguage */
    programmingLanguages: ProgrammingLanguage[];
}

/**
 * Defines the structure of an author object for the extension manifest.
 * This includes the name, email, and URL of the author. The email and URL are optional fields.
 */
export interface Author {
    name: string;
    email?: string;
    url?: string;
}

/**
 * Defines the structure of block metadata for the extension manifest.
 * This metadata contains all the information about a block needed to load its actual {@link Blockly} implementation.
 * The most important information for validating the block are the block type (a unique identifier) and the supported programming languages.
 */
export interface BlockMetadata {
    type: string;
    category?: string;
    args?: BlockArgument[];
    supportedLanguages: ProgrammingLanguage['name'][];
}

/**
 * The structure of a block argument for the extension manifest.
 * This includes the type of the argument (e.g., string, number, boolean), the name of the argument, and an optional check field that can be used to specify what type of blocks can be connected to this argument.
 */
export interface BlockArgument {
    type: string;
    name: string;
    check?: string;
}

/**
 * Defines the structure of a programming language supported by the extension.
 * This includes a unique identifier for the language ({@link LanguageId}) and the name of the code generator.
 * The code generator is a string that identifies the code generator to be used for this language.
 * The actual implementation of the code generator has to be provided by the extension and holds the generator functions for the blocks.
 */
export interface ProgrammingLanguage {
    name: LanguageId;
    codeGenerator: string;
}
