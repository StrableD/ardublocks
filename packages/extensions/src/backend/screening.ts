import type { CatalogExtension } from '../manifest';
import { validateExtensionManifest } from './validation';

/**
 * Screens extensions before they are registered into runtime catalogs.
 */
export class ExtensionScreeningService {
    /**
     * Validates that a discovered extension has a syntactically and semantically valid manifest.
     *
     * @param extension - The discovered {@link CatalogExtension} to screen.
     * @throws {@link ExtensionError} if the manifest is invalid or missing required properties.
     */
    screenEntry(extension: CatalogExtension): void {
        validateExtensionManifest(extension.manifest);
    }
}
