import type { CatalogExtension } from '@/features/extensions/manifest';
import { validateExtensionManifest } from '@/features/extensions/validation';

/**
 * Screens extensions before they are registered into runtime catalogs.
 */
export class ExtensionScreeningService {
    /**
     * Validates one discovered extension entry.
     */
    screen(extension: CatalogExtension): void {
        validateExtensionManifest(extension.manifest);
    }
}