export type LanguageId = string;

export interface LanguageDefinition {
    id: LanguageId;
    label: string;
    fileExtension: string;
    monacoLanguageId?: string;
    defaultCodeGeneratorKey?: string;
}

const BUILTIN_LANGUAGES: Record<string, LanguageDefinition> = {
    arduino: {
        id: 'arduino',
        label: 'Arduino',
        fileExtension: '.ino',
        monacoLanguageId: 'cpp',
        defaultCodeGeneratorKey: 'arduino'
    }
};

export const DEFAULT_LANGUAGE_ID: LanguageId = 'arduino';

export function normalizeLanguageId(value: string): LanguageId {
    return value.trim().toLowerCase();
}

export function listBuiltinLanguages(): LanguageDefinition[] {
    return Object.values(BUILTIN_LANGUAGES);
}

export function getBuiltinLanguage(id: string): LanguageDefinition | undefined {
    return BUILTIN_LANGUAGES[normalizeLanguageId(id)];
}

export function isBuiltinLanguage(id: string): boolean {
    return !!getBuiltinLanguage(id);
}

export function isSupportedLanguage(id: string, extraLanguages: ReadonlyArray<LanguageDefinition> = []): boolean {
    const normalized = normalizeLanguageId(id);
    if (isBuiltinLanguage(normalized)) return true;
    return extraLanguages.some(lang => normalizeLanguageId(lang.id) === normalized);
}
