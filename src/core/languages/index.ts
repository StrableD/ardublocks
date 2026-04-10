/**
 * An unique identifier for a programming language supported by the extension system.
 * This is used to identify the programming language in the extension manifest and in the block metadata.
 */
export type LanguageId = string;

/**
 * Defines the structure of a programming language supported by the extension system.
 * This includes the unique identifier for the language.
 */
export interface LanguageDefinition {
    /** An unique identifier */
    id: LanguageId;
    /** A human-readable label for the language  */
    label: string;
    /** The file extension for the language */
    fileExtension: string;
    /** The language ID for the Monaco editor color theming */
    monacoLanguageId?: string;
    /** The default code generator key for the language. This will normaly be used to resolve the code generator */
    defaultCodeGeneratorKey?: string;
}

/**
 * A record of the built-in programming languages supported by the extension system.
 * This record maps the normalized language ID to the corresponding LanguageDefinition.
 * The built-in languages are always available and do not need to be registered by extensions.
 */
const BUILTIN_LANGUAGES: Record<string, LanguageDefinition> = {
    arduino: {
        id: 'arduino',
        label: 'Arduino',
        fileExtension: '.ino',
        monacoLanguageId: 'cpp',
        defaultCodeGeneratorKey: 'arduino'
    }
};

/** The default language ID for the extension system and application. */
export const DEFAULT_LANGUAGE_ID: LanguageId = 'arduino';

/**
 * Normalizes a language ID by trimming whitespace and converting it to lowercase.
 * This ensures that language IDs are consistent and can be compared in a case-insensitive manner.
 * @param value The language ID to normalize
 * @returns The normalized language ID
 * @example
 * normalizeLanguageId(' Arduino ') // returns 'arduino'
 * normalizeLanguageId('ARDUINO') // returns 'arduino'
 * normalizeLanguageId('arduino') // returns 'arduino'
 */
export function normalizeLanguageId(value: string): LanguageId {
    return value.trim().toLowerCase();
}

/**
 * A helper function to get a list of all built-in languages supported by the extension system.
 * @returns A list of all builtin languages
 */
export function listBuiltinLanguages(): LanguageDefinition[] {
    return Object.values(BUILTIN_LANGUAGES);
}

/**
 * Tries to get the language definition for a given language ID from the built-in languages.
 * If the language ID is not found in the built-in languages, it returns undefined.
 * @param id The language ID to get the language definition for.
 * @returns The language definition for the requested ID if it is a builtin language or undefined
 */
export function getBuiltinLanguage(id: string): LanguageDefinition | undefined {
    return BUILTIN_LANGUAGES[normalizeLanguageId(id)];
}

/**
 * Checks if a given language ID corresponds to a built-in language supported by the extension system.
 * @param id The language ID to check.
 * @returns True if the language ID corresponds to a built-in language, false otherwise.
 */
export function isBuiltinLanguage(id: string): boolean {
    return !!getBuiltinLanguage(id);
}

/**
 * Checks if a given language ID is supported by the extension system, either as a built-in language or as an extra language provided by extensions.
 * @param id The language ID to check.
 * @param extraLanguages An optional array of extra language definitions provided by extensions. This is used to check for support of languages that are not built-in.
 * @returns True if the language ID is supported, false otherwise.
 */
export function isSupportedLanguage(id: string, extraLanguages: ReadonlyArray<LanguageDefinition> = []): boolean {
    const normalized = normalizeLanguageId(id);
    if (isBuiltinLanguage(normalized)) return true;
    return extraLanguages.some(lang => normalizeLanguageId(lang.id) === normalized);
}
