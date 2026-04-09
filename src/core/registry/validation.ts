import { CodeGenerator } from 'blockly';
import { ExtensionError, ExtensionErrorCode } from '../extensions/errors';
import { Author, BlockArgument, BlockMetadata, ExtensionManifest } from '../extensions/types';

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

export function validateBlocks(blocks: unknown): blocks is BlockMetadata[] {
    if (!Array.isArray(blocks)) {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Blocks must be an array.');
    }
    for (const block of blocks) {
        validateBlockMetadata(block);
    }
    return true;
}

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

export function validateAuthors(authors: unknown): authors is Author[] {
    if (!Array.isArray(authors)) {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Authors must be an array.');
    }
    for (const author of authors) {
        validateAuthor(author);
    }
    return true;
}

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

export function validateProgrammingLanguages(languages: unknown): languages is ExtensionManifest['programmingLanguages'] {
    if (!Array.isArray(languages)) {
        throw new ExtensionError(ExtensionErrorCode.MissingManifestProperty, 'Programming languages must be an array.');
    }
    for (const language of languages) {
        validateProgrammingLanguage(language);
    }
    return true;
}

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
