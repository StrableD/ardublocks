import type { ExtensionManifest } from './manifest';

/**
 * Lightweight extension runtime entry used by registry tests and orchestration.
 */
export interface RegisteredExtension {
    manifest: ExtensionManifest;
    activate: () => Promise<void>;
    deactivate: () => Promise<void>;
}

/**
 * Registry for loaded extensions.
 */
export class ExtensionRegistry {
    private static instance: ExtensionRegistry | null = null;
    private extensions = new Map<string, RegisteredExtension>();

    private constructor() {}

    static getInstance(): ExtensionRegistry {
        if (!ExtensionRegistry.instance) {
            ExtensionRegistry.instance = new ExtensionRegistry();
        }
        return ExtensionRegistry.instance;
    }

    register(extension: RegisteredExtension): void {
        if (this.extensions.has(extension.manifest.id)) {
            throw new Error(`Duplicate extension id: ${extension.manifest.id}`);
        }
        this.extensions.set(extension.manifest.id, extension);
    }

    hasId(id: string): boolean {
        return this.extensions.has(id);
    }

    getById(id: string): RegisteredExtension | undefined {
        return this.extensions.get(id);
    }

    list(): RegisteredExtension[] {
        return Array.from(this.extensions.values());
    }

    clear(): void {
        this.extensions.clear();
    }
}
