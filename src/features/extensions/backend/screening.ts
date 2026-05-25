import type { CatalogExtension } from '../manifest';
import { validateExtensionManifest, validateExtensionModule } from './validation';
import { Extension } from '../sdk';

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