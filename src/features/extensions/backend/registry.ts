import { CatalogExtension } from '../manifest';
import { Extension } from '../sdk';

type RegisteredExtension = Extension & CatalogExtension

/**
 * Registry for loaded extensions.
 */
export class ExtensionRegistry {
    private extensions = new Map<string, RegisteredExtension>();

    /**
     * Registers an extension into the catalog.
     * @param extension - The extension to register.
     * @throws {Error} If an extension with the same ID is already registered.
     */
    register(extension: RegisteredExtension): void {
        if (this.extensions.has(extension.manifest.id)) {
            throw new Error(`Duplicate extension id: ${extension.manifest.id}`);
        }
        this.extensions.set(extension.manifest.id, extension);
    }

    /**
     * Checks if an extension with the given ID is registered.
     * @param id - The ID to check.
     * @returns True if the extension is registered, false otherwise.
     */
    hasId(id: string): boolean {
        return this.extensions.has(id);
    }

    /**
     * Retrieves a registered extension by its ID.
     * @param id - The ID of the extension.
     * @returns The registered extension if found, or undefined otherwise.
     */
    getById(id: string) {
        return this.extensions.get(id);
    }

    /**
     * Lists all registered extensions.
     * @returns An array of all registered extensions.
     */
    list() {
        return Array.from(this.extensions.values());
    }

    /**
     * Clears all registered extensions from the registry.
     */
    clear(): void {
        this.extensions.clear();
    }
}