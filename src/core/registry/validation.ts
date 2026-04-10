import { CodeGenerator } from 'blockly';
import { ExtensionError, ExtensionErrorCode } from '../extensions/errors';
import { Author, BlockArgument, BlockMetadata, ExtensionManifest } from '../extensions/types';

/**
 * Validates the block arguments defined in the extension manifest.
 * This function checks if the block argument is an object and has the required properties (type and name) with valid types.
 * @param arg The block argument to validate
 * @returns True if the block argument is valid, otherwise it throws an ExtensionError with a specific error code and message.
 */
export function validateBlockArgument(arg: unknown): arg is BlockArgument {
    if (typeof arg !== 'object' || arg === null) {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Block argument must be an object.');
    }
    const { type, name, check } = arg as BlockArgument;
    if (typeof type !== 'string' || typeof name !== 'string') {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Block argument must have a valid type and name.');
    }
    if (check !== undefined && typeof check !== 'string') {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Block argument must have a valid check property.');
    }
    return true;
}

/**
 * Validates the block metadata defined in the extension manifest.
 * This function checks if the block metadata is an object and has the required properties (type and supportedLanguages) with valid types.
 * It also validates the optional properties (category and args) if they are provided.
 * @param block The block metadata to validate
 * @returns True if the block metadata is valid, otherwise it throws an ExtensionError with a specific error code and message.
 */
export function validateBlockMetadata(block: unknown): block is BlockMetadata {
    if (typeof block !== 'object' || block === null) {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Block metadata must be an object.');
    }
    const { type, category, args, supportedLanguages } = block as BlockMetadata;
    if (typeof type !== 'string') {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Block metadata must have a valid type.');
    }
    if (category !== undefined && typeof category !== 'string') {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Block metadata must have a valid category.');
    }
    if (args !== undefined) {
        if (!Array.isArray(args)) {
            throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Block metadata must have a valid args property.');
        }
        for (const arg of args) {
            validateBlockArgument(arg);
        }
    }
    if (!Array.isArray(supportedLanguages) || supportedLanguages.some(lang => typeof lang !== 'string')) {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Block metadata must have valid supported languages.');
    }
    if (supportedLanguages.length === 0) {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Block metadata must have at least one supported language.');
    }
    return true;
}

/**
 * Validates an array of block metadata defined in the extension manifest.
 * This function checks if the blocks property is an array and validates each block metadata object in the array.
 * @param blocks The array of block metadata to validate
 * @returns True if all block metadata objects are valid, otherwise it throws an ExtensionError with a specific error code and message.
 */
export function validateBlocks(blocks: unknown): blocks is BlockMetadata[] {
    if (!Array.isArray(blocks)) {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Blocks must be an array.');
    }
    for (const block of blocks) {
        validateBlockMetadata(block);
    }
    return true;
}

/**
 * Validates an author object defined in the extension manifest.
 * This function checks if the author is an object and has the required property (name) with a valid type.
 * It also validates the optional properties (email and url) if they are provided.
 * @param author The author object to validate
 * @returns True if the author object is valid, otherwise it throws an ExtensionError with a specific error code and message.
 */
export function validateAuthor(author: unknown): author is Author {
    if (typeof author !== 'object' || author === null) {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Author must be an object.');
    }
    const { name, email, url } = author as Author;
    if (typeof name !== 'string' || name === '') {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Author must have a valid name.');
    }
    if (email !== undefined && typeof email !== 'string') {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Author must have a valid email.');
    }
    if (url !== undefined && typeof url !== 'string') {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Author must have a valid url.');
    }
    return true;
}

/**
 * Validates an array of author objects defined in the extension manifest.
 * This function checks if the authors property is an array and validates each author object in the array.
 * @param authors The array of author objects to validate
 * @returns True if all author objects are valid, otherwise it throws an ExtensionError with a specific error code and message.
 */
export function validateAuthors(authors: unknown): authors is Author[] {
    if (!Array.isArray(authors)) {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Authors must be an array.');
    }
    for (const author of authors) {
        validateAuthor(author);
    }
    return true;
}

/**
 * Validates a programming language object defined in the extension manifest.
 * This function checks if the programming language is an object and has the required properties (name and codeGenerator) with valid types.
 * @param language The programming language object to validate
 * @returns True if the programming language object is valid, otherwise it throws an ExtensionError with a specific error code and message.
 */
export function validateProgrammingLanguage(language: unknown): language is ExtensionManifest['programmingLanguages'][number] {
    if (typeof language !== 'object' || language === null) {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Programming language must be an object.');
    }
    const { name, codeGenerator } = language as ExtensionManifest['programmingLanguages'][number];
    if (typeof name !== 'string' || name === '') {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Programming language must have a valid name.');
    }
    if (typeof codeGenerator !== 'string' || codeGenerator === '') {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Programming language must have a valid code generator.');
    }
    return true;
}

/**
 * Validates an array of programming language objects defined in the extension manifest.
 * This function checks if the programmingLanguages property is an array and validates each programming language object in the array.
 * @param languages The array of programming language objects to validate
 * @returns True if all programming language objects are valid, otherwise it throws an ExtensionError with a specific error code and message.
 */
export function validateProgrammingLanguages(languages: unknown): languages is ExtensionManifest['programmingLanguages'] {
    if (!Array.isArray(languages)) {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Programming languages must be an array.');
    }
    for (const language of languages) {
        validateProgrammingLanguage(language);
    }
    return true;
}

/**
 * Validates that all block metadata objects in the extension manifest reference only supported programming languages.
 * This function checks if each language referenced in the supportedLanguages property of each block metadata object is included in the provided list of supported languages.
 * @param blocks The array of block metadata objects to validate
 * @param languages The array of supported programming language names to check against
 * @returns True if all block metadata objects reference only supported programming languages, otherwise it throws an ExtensionError with a specific error code and message.
 */
export function validateBlockLanguages(blocks: BlockMetadata[], languages: string[]): boolean {
    const languageSet = new Set(languages);
    for (const block of blocks) {
        for (const lang of block.supportedLanguages) {
            if (!languageSet.has(lang)) {
                throw new ExtensionError(ExtensionErrorCode.UnknownLanguage, `Block type "${block.type}" references unknown language "${lang}".`);
            }
        }
    }
    return true;
}

/**
 * Validates the extension manifest object to ensure it conforms to the expected structure and contains all required properties with valid types.
 * This function checks the overall structure of the manifest, validates each property, and ensures that there are no duplicate block types or generator languages.
 * @param manifest The extension manifest object to validate
 * @returns True if the manifest is valid, otherwise it throws an ExtensionError with a specific error code and message.
 */
export function validateExtensionManifest(manifest: unknown): manifest is ExtensionManifest {
    if (typeof manifest !== 'object' || manifest === null) {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Manifest must be an object.');
    }
    const { manifestVersion, id, name, version, description, authors, repository, license, blocks, programmingLanguages } = manifest as ExtensionManifest;
    if (manifestVersion !== 1) {
        throw new ExtensionError(ExtensionErrorCode.InvalidManifestVersion);
    }
    if (
        typeof id !== 'string' ||
        id === '' ||
        typeof name !== 'string' ||
        name === '' ||
        typeof version !== 'string' ||
        version === '' ||
        typeof license !== 'string' ||
        license === ''
    ) {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'One of the required properties (id, name, version, license) is missing or invalid.');
    }
    if (description !== undefined && typeof description !== 'string') {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'The description property is invalid.');
    }
    if (authors !== undefined) {
        validateAuthors(authors);
    }
    if (repository !== undefined && typeof repository !== 'string') {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'The repository property is invalid.');
    }
    validateBlocks(blocks);
    validateProgrammingLanguages(programmingLanguages);
    if (new Set(blocks.map(block => block.type)).size !== blocks.length) {
        throw new ExtensionError(ExtensionErrorCode.DuplicateBlockType);
    }
    if (new Set(programmingLanguages.map(lang => lang.name)).size !== programmingLanguages.length) {
        throw new ExtensionError(ExtensionErrorCode.DuplicateGeneratorLanguage);
    }
    validateBlockLanguages(
        blocks,
        programmingLanguages.map(lang => lang.name)
    );
    return true;
}

export function validateGeneratorKey(codeGenerator: CodeGenerator["forBlock"], blockTypes: string[]): boolean {
    if (typeof codeGenerator !== 'object' || codeGenerator === null || typeof codeGenerator.forBlock !== 'object' || codeGenerator.forBlock === null) {
        throw new ExtensionError(ExtensionErrorCode.MissingGeneratorKey, 'Code generator must be an object with a forBlock property.');
    }
    const generationKeys = Object.keys(codeGenerator.forBlock);
    for (const key of blockTypes) {
        if (!generationKeys.includes(key)) {
            throw new ExtensionError(ExtensionErrorCode.MissingGeneratorKey, `Code generator is missing a key for block type "${key}".`);
        }
    }
    return true;
}
