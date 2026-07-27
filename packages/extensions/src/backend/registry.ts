import type { CatalogExtension } from '../manifest';
import type { Extension } from '../sdk';

/**
 * Combined extension type holding both runtime implementation and catalog metadata.
 */
export type RegisteredExtension = Extension & CatalogExtension;

/**
 * In-memory registry storing validated, loaded extensions.
 */
export class ExtensionRegistry {
    private extensions = new Map<string, RegisteredExtension>();

    /**
     * Registers an extension in the registry.
     *
     * @param extension - The {@link RegisteredExtension} to store.
     * @throws Error if an extension with the same ID is already registered.
     */
    register(extension: RegisteredExtension): void {
        if (this.extensions.has(extension.manifest.id)) {
            throw new Error(`Duplicate extension id: ${extension.manifest.id}`);
        }
        this.extensions.set(extension.manifest.id, extension);
    }

    /**
     * Checks if an extension with the specified ID exists in the registry.
     *
     * @param id - Extension identifier string.
     * @returns `true` if the ID is registered, `false` otherwise.
     */
    hasId(id: string): boolean {
        return this.extensions.has(id);
    }

    /**
     * Retrieves a registered extension by its ID.
     *
     * @param id - Extension identifier string.
     * @returns The {@link RegisteredExtension} or `undefined` if not present.
     */
    getById(id: string): RegisteredExtension | undefined {
        return this.extensions.get(id);
    }

    /**
     * Lists all registered extensions.
     *
     * @returns An array containing all registered {@link RegisteredExtension} items.
     */
    list(): RegisteredExtension[] {
        return Array.from(this.extensions.values());
    }

    /**
     * Clears all registered extensions from the registry.
     */
    /**
     * Clears all registered extensions from the registry.
     */
    clear(): void {
        this.extensions.clear();
    }
}
