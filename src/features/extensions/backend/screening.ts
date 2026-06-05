import type { CatalogExtension } from '../manifest';
import { validateExtensionManifest } from './validation';

/**
 * Screens extensions before they are registered into runtime catalogs.
 */
export class ExtensionScreeningService {
    /**
     * Validates one discovered extension entry.
     */
    screenEntry(extension: CatalogExtension): void {
        validateExtensionManifest(extension.manifest);
    }
}