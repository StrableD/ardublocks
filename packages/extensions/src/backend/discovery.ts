import { join } from 'node:path';
import { DiscoveryService } from '@ardublocks/link/backend/api';
import { logger } from '@ardublocks/logging/backend';
import type { CatalogExtension, ExtensionOrigin } from '../manifest';

/**
 * Discovered catalog extension entry prior to parsing the manifest file.
 */
export type DiscoveredCatalogExtension = Omit<CatalogExtension, 'manifest'>;

/**
 * Service responsible for scanning filesystem directories to discover available extensions.
 */
export class ExtensionDiscoveryService extends DiscoveryService<DiscoveredCatalogExtension> {
    private discoveredExtensions: DiscoveredCatalogExtension[] = [];

    /**
     * Scans builtin, first-party, and third-party extension roots and returns all discovered extension entries.
     *
     * @returns A promise resolving to an array of discovered catalog extension metadata.
     */
    async discoverAll(): Promise<void> {
        const builtin = this.readManifestDirectories(this.getBuiltinRoots('extensions'), 'builtin');
        const firstParty = this.readManifestDirectories(this.getFirstPartyRoots('extensions'), 'first-party');
        const thirdParty = this.readManifestDirectories(this.getThirdPartyRoots('extensions'), 'third-party');
        await Promise.all([builtin, firstParty, thirdParty]).then(([builtin, firstParty, thirdParty]) => {
            this.discoveredExtensions = [...builtin, ...firstParty, ...thirdParty];
        });
    }

    listAll(): DiscoveredCatalogExtension[] {
        return this.discoveredExtensions;
    }

    /**
     * Reads manifest directories and discovers catalog extensions.
     * @param roots - An array of root directories to scan for manifests.
     * @param origin - The origin type of the extensions being read.
     * @returns A {@link Promise} that resolves to an array of discovered catalog extensions.
     */
    private async readManifestDirectories(roots: string[], origin: ExtensionOrigin) {
        logger.debug(`Reading extension manifest directories for origin "${origin}"`, { roots });
        const result = [];

        for (const root of roots) {
            if (!(await this.exists(root))) {
                continue;
            }
            for await (const extensionRoot of this.walkFolder(root, 'manifest.json')) {
                const manifestPath = join(extensionRoot, 'manifest.json');
                result.push({
                    origin,
                    rootPath: extensionRoot,
                    manifestPath
                } as DiscoveredCatalogExtension);
            }
        }
        logger.debug(`Discovered ${result.length} extensions for origin "${origin}"`, { origin });
        return result;
    }
}
