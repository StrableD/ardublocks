import { ExtensionError, ExtensionErrorCode } from '../extensions/errors';
import { Registry } from './index';
import { Extension } from '../extensions/types';
import { validateExtensionManifest } from './validation';

export class ExtensionRegistry implements Registry<Extension> {
    private extensions: Map<string, Extension> = new Map();
    private static instance: ExtensionRegistry;

    private constructor() {}

    static getInstance(): ExtensionRegistry {
        if (!ExtensionRegistry.instance) {
            ExtensionRegistry.instance = new ExtensionRegistry();
        }
        return ExtensionRegistry.instance;
    }

    register(extension: Extension): void {
        if (this.extensions.has(extension.manifest.id)) {
            throw new ExtensionError(ExtensionErrorCode.DuplicateID);
        }
        validateExtensionManifest(extension.manifest);
        this.extensions.set(extension.manifest.id, extension);
    }

    get(id: string): Extension | undefined {
        return this.extensions.get(id);
    }

    has(id: string): boolean {
        return this.extensions.has(id);
    }

    list(): Extension[] {
        return Array.from(this.extensions.values());
    }

    clear(): void {
        this.extensions.clear();
    }
}
