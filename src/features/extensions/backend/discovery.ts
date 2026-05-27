import { join, resolve } from 'path';
import type { CatalogExtension, ExtensionOrigin } from '@/features/extensions/manifest';
import { homedir } from 'os';
import { access, constants, opendir } from 'fs/promises';
import logger from '@/features/logging';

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
        const builtin = this.readManifestDirectories(this.getBuiltinRoots(), 'builtin');
        const firstParty = this.readManifestDirectories(this.getFirstPartyRoots(), 'first-party');
        const thirdParty = this.readManifestDirectories(this.getThirdPartyRoots(), 'third-party');
        await Promise.all([builtin, firstParty, thirdParty]).then(([builtin, firstParty, thirdParty]) => {
            this.discoveredExtensions = [
                ...builtin,
                ...firstParty,
                ...thirdParty
            ]
        })
        return this.discoveredExtensions
    }

    private async pathExists(path: string) {
        try {
            await access(path, constants.F_OK);
            return true
        } catch {
            return false
        }
    }

    private getBuiltinRoots(): string[] {
        return [resolve(process.cwd(), 'dist', 'extensions', 'builtin')];
    }

    private getFirstPartyRoots(): string[] {
        return [resolve(process.cwd(), 'dist', 'extensions', 'first-party')];
    }

    private getThirdPartyRoots(): string[] {
        const roots = [resolve(homedir(), '.ardublocks', 'extensions')];
        const fromEnv = process.env.ARDUBLOCKS_THIRD_PARTY_EXTENSION_DIR;
        if (typeof fromEnv === 'string' && fromEnv.trim().length > 0) {
            roots.push(
                ...fromEnv
                    .split(':')
                    .map(entry => resolve(entry.trim()))
                    .filter(Boolean)
            )
        }
        return roots
    }

    private async readManifestDirectories(roots: string[], origin: ExtensionOrigin) {
        logger.debug(`Reading extension manifest directories for origin "${origin}"`, { roots });
        const result = [];

        for (const root of roots) {
            if (!(await this.pathExists(root))) {
                continue;
            }
            for await (const extensionRoot of this.walkExtensionRoots(root)) {
                const manifestPath = join(extensionRoot, 'manifest.json');
                if (!(await this.pathExists(manifestPath))) {
                    continue;
                }
                result.push({
                    origin,
                    rootPath: extensionRoot,
                    manifestPath,
                } as DiscoveredCatalogExtension)
            }
        }
        logger.debug(`Discovered ${result.length} extensions for origin "${origin}"`, { origin });
        return result
    }

    private async *walkExtensionRoots(root: string) {
        const dir = await opendir(root);
        for await (const entry of dir) {
            if(!entry.isDirectory()) {
                continue;
            }
            const childPath = join(root, entry.name);
            yield childPath;
        }
    }
}