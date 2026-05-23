import { constants } from 'fs';
import { access, opendir, readFile } from 'fs/promises';
import { join, resolve } from 'path';
import { homedir } from 'os';
import type { CatalogExtension, ExtensionCatalogEntry, ExtensionManifest, ExtensionOrigin } from '@/features/extensions/manifest';
import { validateExtensionManifest } from '@/features/extensions/validation';
import { logger } from '@/features/logging/logger';

/**
 * Node-side extension catalog that merges built-ins with first-party and
 * third-party filesystem extensions.
 */
export class FileSystemExtensionCatalog {
    private static instance: FileSystemExtensionCatalog | null = null;
    private extensions: CatalogExtension[] = [];
    private loadState: Promise<void> | null = null;

    private constructor() {
        this.loadExtensions();
    }

    /** Returns singleton catalog instance. */
    static getInstance(): FileSystemExtensionCatalog {
        if (!FileSystemExtensionCatalog.instance) {
            FileSystemExtensionCatalog.instance = new FileSystemExtensionCatalog();
        }
        return FileSystemExtensionCatalog.instance;
    }

    /** Lists all known extension manifests. */
    async listExtensions(): Promise<ExtensionCatalogEntry[]> {
        if (this.loadState) {
            await this.loadState;
        }
        return this.extensions.map(({ origin, manifest }) => ({ origin, manifest }));
    }

    async getExtensionById(id: string): Promise<CatalogExtension | null> {
        if (this.loadState) {
            await this.loadState;
        }
        return this.extensions.find(extension => extension.manifest.id === id) ?? null;
    }

    async reloadExtensions(): Promise<void> {
        this.loadExtensions();
    }

    private loadExtensions(): void {
        const builtin = this.readManifestDirectories(this.getBuiltinRoots(), 'builtin');
        const firstParty = this.readManifestDirectories(this.getFirstPartyRoots(), 'first-party');
        const thirdParty = this.readManifestDirectories(this.getThirdPartyRoots(), 'third-party');
        this.loadState = Promise.all([builtin, firstParty, thirdParty]).then(([builtin, firstParty, thirdParty]) => {
            const deduped = new Map<string, CatalogExtension>();
            for (const extension of [...builtin, ...firstParty, ...thirdParty]) {
                if (deduped.has(extension.manifest.id)) {
                    logger.warn('Skipping duplicate extension id', {
                        extensionId: extension.manifest.id,
                        origin: extension.origin,
                        manifestPath: extension.manifestPath
                    });
                    continue;
                }
                deduped.set(extension.manifest.id, extension);
            }
            this.extensions = Array.from(deduped.values());
        });
    }

    private getBuiltinRoots(): string[] {
        return [resolve(process.cwd(), 'src/extensions/builtin')];
    }

    private getFirstPartyRoots(): string[] {
        return [resolve(process.cwd(), 'src/extensions/first-party')];
    }

    private getThirdPartyRoots(): string[] {
        const roots = [resolve(homedir(), '.ardublocks/extensions')];
        const fromEnv = process.env.ARDUBLOCKS_THIRD_PARTY_EXTENSIONS_DIR;
        if (typeof fromEnv === 'string' && fromEnv.trim().length > 0) {
            roots.push(
                ...fromEnv
                    .split(':')
                    .map(entry => resolve(entry.trim()))
                    .filter(Boolean)
            );
        }
        return roots;
    }

    private async readManifestDirectories(roots: string[], origin: ExtensionOrigin): Promise<CatalogExtension[]> {
        const result: CatalogExtension[] = [];

        for (const root of roots) {
            if (!(await this.exists(root))) {
                continue;
            }
            for await (const extensionRoot of this.walkExtensionRoots(root)) {
                const manifestPath = join(extensionRoot, 'manifest.json');
                if (!(await this.exists(manifestPath))) {
                    continue;
                }

                try {
                    const manifestRaw = await readFile(manifestPath, 'utf8');
                    const manifest = JSON.parse(manifestRaw) as ExtensionManifest;
                    validateExtensionManifest(manifest);
                    result.push({ origin, rootPath: extensionRoot, manifestPath, manifest });
                } catch (error) {
                    logger.warn('Skipping invalid extension manifest', {
                        origin,
                        manifestPath,
                        error: error instanceof Error ? error.message : String(error)
                    });
                }
            }
        }

        return result;
    }

    private async *walkExtensionRoots(root: string): AsyncGenerator<string> {
        const dir = await opendir(root);
        for await (const entry of dir) {
            if (!entry.isDirectory()) {
                continue;
            }
            const childPath = join(root, entry.name);
            yield childPath;
        }
    }

    private async exists(path: string): Promise<boolean> {
        try {
            await access(path, constants.F_OK);
            return true;
        } catch {
            return false;
        }
    }
}
