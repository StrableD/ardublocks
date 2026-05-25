import { CatalogExtension } from '../manifest';
import { Extension } from '../sdk';

type RegisteredExtension = Extension & CatalogExtension

/**
 * Registry for loaded extensions.
 */
export class ExtensionRegistry {
    private extensions = new Map<string, RegisteredExtension>();

    register(extension: RegisteredExtension): void {
        if (this.extensions.has(extension.manifest.id)) {
            throw new Error(`Duplicate extension id: ${extension.manifest.id}`);
        }
        this.extensions.set(extension.manifest.id, extension);
    }

    hasId(id: string): boolean {
        return this.extensions.has(id);
    }

    getById(id: string) {
        return this.extensions.get(id);
    }

    list() {
        return Array.from(this.extensions.values());
    }

    clear(): void {
        this.extensions.clear();
    }
}