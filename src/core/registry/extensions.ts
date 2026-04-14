import { ExtensionError, ExtensionErrorCode } from '../extensions/errors';
import { Extension } from '../extensions/types';
import { validateExtensionManifest } from './validation';

/**
 * The ExtensionRegistry class is a singleton that manages the registration and retrieval of extensions.
 * It maintains a map of extensions by their unique IDs and provides methods to register new extensions, retrieve extensions by ID, check for the existence of extensions, list all registered extensions, and clear the registry.
 * This class is used internally by the extension system to manage the extensions defined in the extension manifests and to provide access to them when needed.
 * It also ensures that there are no duplicate extension IDs registered and that extension manifests are properly validated before registration.
 */
export class ExtensionRegistry {
    private extensions: Map<string, Extension> = new Map();
    private static instance: ExtensionRegistry;

    private constructor() {}

    /**
     * Gets the singleton instance of the ExtensionRegistry. 
     * If the instance does not exist, it creates a new one.
     * @returns The singleton instance of the ExtensionRegistry
     */
    static getInstance(): ExtensionRegistry {
        if (!ExtensionRegistry.instance) {
            ExtensionRegistry.instance = new ExtensionRegistry();
        }
        return ExtensionRegistry.instance;
    }

    /**
     * Registers an {@link Extension} in the registry.
     * After the registration is completed the extension can be accessed by its unique ID.
     * @param extension The {@link Extension} to be registered
     * @throws {@link ExtensionError} 
     * If an extension with the same ID already exists or if the extension manifest is invalid
     */
    register(extension: Extension): void {
        if (this.extensions.has(extension.manifest.id)) {
            throw new ExtensionError(ExtensionErrorCode.DuplicateID);
        }
        validateExtensionManifest(extension.manifest);
        this.extensions.set(extension.manifest.id, extension);
    }

    /**
     * Retrieves an extension by its unique ID.
     * It returns the extension that matches the given ID, or undefined if no extension with the given ID is found.
     * @param id The unique ID of the extension to retrieve
     * @returns The extension that matches the given ID, or undefined if no extension with the given ID is found
     */
    get(id: string): Extension | undefined {
        return this.extensions.get(id);
    }

    /**
     * Checks if an extension with the given ID exists in the registry.
     * It returns true if an extension with the given ID is found, otherwise it returns false.
     * @param id The unique ID of the extension to check for
     * @returns True if an extension with the given ID is found, otherwise false
     */
    has(id: string): boolean {
        return this.extensions.has(id);
    }

    /**
     * Lists all registered extensions in the registry.
     * It returns an array of all registered extensions. If no extensions are registered, it returns an empty array.
     * @returns An array of all registered extensions, or an empty array if no extensions are registered
     */
    list(): Extension[] {
        return Array.from(this.extensions.values());
    }

    /**
     * Clears all registered extensions from the registry.
     * This method is useful for testing purposes or when the registry needs to be reset to an empty state.
     */
    clear(): void {
        this.extensions.clear();
    }
}
