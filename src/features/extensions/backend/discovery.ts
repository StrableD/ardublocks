import { FileSystemExtensionCatalog } from './FileSystemExtensionCatalog';
import type { CatalogExtension } from '@/features/extensions/manifest';

/**
 * Discovers extensions available to the backend.
 */
export class ExtensionDiscoveryService {
    /**
     * Returns all discovered extension catalog entries.
     */
    async discoverAll(): Promise<CatalogExtension[]> {
        return FileSystemExtensionCatalog.getInstance().listExtensions();
    }
}