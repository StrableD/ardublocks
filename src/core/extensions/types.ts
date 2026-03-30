import { LanguageId } from "../languages";

export type Extension = {
    manifest: ExtensionManifest;
    activate: () => Promise<void>;
    deactivate: () => Promise<void>;
};

export interface ExtensionManifest {
    manifestVersion: 1;
    id: string;
    name: string;
    version: string;
    description?: string;
    authors?: Author[];
    repository?: string;
    license: string;
    blocks: BlockMetadata[];
    programmingLanguages: ProgrammingLanguage[];
}

export interface Author {
    name: string;
    email?: string;
    url?: string;
}

export interface BlockMetadata {
    type: string;
    category?: string;
    args?: BlockArgument[];
    supportedLanguages: ProgrammingLanguage['name'][];
}

export interface BlockArgument {
    type: string;
    name: string;
    check?: string;
}

export interface ProgrammingLanguage {
    name: LanguageId;
    codeGenerator: string;
}