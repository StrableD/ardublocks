import { join } from 'path';
import type { CatalogExtension, ExtensionOrigin } from '@/features/extensions/manifest';
import { logger } from '@/features/logging/backend';
import { exists, getBuiltinRoots, getFirstPartyRoots, getThirdPartyRoots, walkFolder } from '@/features/backendUtils';

type DiscoveredCatalogExtension = Omit<CatalogExtension, 'manifest'>;

/**
 * Discovers extensions available to the backend.
 */
export class ExtensionDiscoveryService {
    private discoveredExtensions: DiscoveredCatalogExtension[] = [];

    /**
     * Returns all discovered extension catalog entries.
     */
    async discoverAll(): Promise<DiscoveredCatalogExtension[]> {
        const builtin = this.readManifestDirectories(getBuiltinRoots('extensions'), 'builtin');
        const firstParty = this.readManifestDirectories(getFirstPartyRoots('extensions'), 'first-party');
        const thirdParty = this.readManifestDirectories(getThirdPartyRoots('extensions'), 'third-party');
        await Promise.all([builtin, firstParty, thirdParty]).then(([builtin, firstParty, thirdParty]) => {
            this.discoveredExtensions = [...builtin, ...firstParty, ...thirdParty];
        });
        return this.discoveredExtensions;
    }

    private async readManifestDirectories(roots: string[], origin: ExtensionOrigin) {
        logger.debug(`Reading extension manifest directories for origin "${origin}"`, { roots });
        const result = [];

        for (const root of roots) {
            if (!(await exists(root))) {
                continue;
            }
            for await (const extensionRoot of walkFolder(root, 'manifest.json')) {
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
