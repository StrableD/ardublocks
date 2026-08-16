import { readFile, cp, mkdir, rm, stat } from 'fs/promises';
import AdmZip from 'adm-zip';
import { exec } from 'child_process';
import { promisify } from 'util';
import { getThirdPartyRoots } from '@/features/backendUtils';
import { ExtensionDiscoveryService } from './discovery';
import { loadExtension } from './loader';
import { ExtensionScreeningService } from './screening';
import { ExtensionRegistry } from '@/features/extensions/backend/registry';
import { logger } from '@/features/logging/backend';
import { CatalogExtension, ExtensionManifest } from '../manifest';
import { Extension } from '../sdk';
import { resolve, basename, extname, join } from 'path';

/**
 * Coordinates extension discovery and registration at backend startup.
 */
export class ExtensionBackendOrchestrator {
    private discovery = new ExtensionDiscoveryService();
    private screening = new ExtensionScreeningService();
    private registry = new ExtensionRegistry();
    private initialized = false;

    constructor() {
        this.init();
    }

    /**
     * Initializes the orchestrator by discovering and registering extensions.
     * @returns A {@link Promise} that resolves when initialization is complete.
     */
    async init() {
        if (!this.initialized) {
            await this.processExtensions();
            logger.info('Extension backend orchestrator initialized');
            this.initialized = true;
        }
    }

    /**
     * Discovers and registers all loadable extensions.
     */
    async processExtensions(): Promise<void> {
        this.registry.clear();

        const discovered = await this.discovery.discoverAll();
        logger.debug(`Discovered ${discovered.length} extensions in catalog`);
        for (const discoveredExtension of discovered) {
            try {
                const manifestRaw = await readFile(discoveredExtension.manifestPath, 'utf-8');
                const manifest = JSON.parse(manifestRaw) as ExtensionManifest;
                const extension: CatalogExtension = {
                    ...discoveredExtension,
                    manifest: manifest
                };
                try {
                    this.screening.screenEntry(extension);
                    await loadExtension(this.registry, extension);
                } catch (error) {
                    logger.warn('Skipping extension during backend orchestration', {
                        extensionId: extension.manifest.id,
                        error: error instanceof Error ? error.message : String(error)
                    });
                }
            } catch (error) {
                logger.error('Skipping extension', { message: error instanceof Error ? error.message : String(error) });
            }
        }
        logger.info(`Processed ${discovered.length} extensions`);
        logger.debug(
            `Registered extensions: ${this.registry
                .list()
                .map(ext => ext.manifest.id)
                .join(', ')}`
        );
    }

    /**
     * Returns a list of all registered catalog extensions.
     * @returns An array of {@link CatalogExtension} objects.
     */
    listRegisteredCatalogExtensions(): CatalogExtension[] {
        return this.registry.list();
    }

    /**
     * Returns a list of all loaded extensions.
     * @returns An array of {@link Extension} objects.
     */
    listLoadedExtensions(): Extension[] {
        return this.registry.list();
    }

    /**
     * Retrieves a registered catalog extension by its ID.
     * @param id - The ID of the extension to retrieve.
     * @returns The {@link CatalogExtension} or undefined if not found.
     */
    getRegisteredCatalogExtensionById(id: string): CatalogExtension | undefined {
        return this.registry.getById(id);
    }

    /**
     * Retrieves a loaded extension by its ID.
     * @param id - The ID of the extension to retrieve.
     * @returns The {@link Extension} or undefined if not found.
     */
    getLoadedExtensionById(id: string): Extension | undefined {
        const ext = this.registry.getById(id);
        if (ext === undefined) return undefined;
        return {
            activate: ext.activate,
            deactivate: ext.deactivate,
            contributes: ext.contributes
        };
    }

    /**
     * Retrieves the bundled source code for a specific loaded extension by its ID.
     * @param id - The ID of the extension.
     * @returns A {@link Promise} resolving to the bundled source string or undefined if not found.
     */
    async getLoadedExtensionBundleById(id: string): Promise<string | undefined> {
        const ext = this.registry.getById(id);
        if (ext === undefined) return undefined;

        const bundlePath = resolve(ext.rootPath, 'dist', 'index.js');
        const bundleSource = await readFile(bundlePath, 'utf-8');
        return bundleSource;
    }

    /**
     * Installs an extension from a specified source.
     * @param payload - The installation details containing the source path/URL and the type ('local', 'zip', 'git').
     * @returns A promise that resolves when the installation is complete.
     */
    async installExtension(payload: { source: string; type: string }): Promise<void> {
        const roots = getThirdPartyRoots();
        if (roots.length === 0) throw new Error('No third-party extensions root configured');
        const thirdPartyRoot = roots[0];

        const folderName = basename(payload.source, extname(payload.source)) + '-' + Date.now().toString();
        const targetPath = join(thirdPartyRoot, folderName);

        const stats = await stat(targetPath).catch(() => null);
        if (stats) throw new Error('Extension already exists');

        if (payload.type === 'local') {
            await cp(payload.source, targetPath, { recursive: true });
        } else if (payload.type === 'zip') {
            await mkdir(targetPath, { recursive: true });
            const zipBuffer = await readFile(payload.source);
            const zip = new AdmZip(zipBuffer);
            await new Promise<void>((resolvePromise, reject) => {
                zip.extractAllToAsync(targetPath, true, false, (error) => {
                    if (error) reject(error);
                    else resolvePromise();
                });
            });
        } else if (payload.type === 'git') {
            if (!payload.source.startsWith('http://') && !payload.source.startsWith('https://')) {
                throw new Error('Invalid Git URL');
            }
            const execAsync = promisify(exec);
            await execAsync(`git clone ${payload.source} ${targetPath}`);
        } else {
            throw new Error(`Unsupported installation type: ${payload.type}`);
        }
    }

    /**
     * Uninstalls an extension by its ID.
     * @param id - The ID of the extension to uninstall.
     * @returns A promise that resolves when the extension is removed.
     */
    async uninstallExtension(id: string): Promise<void> {
        const roots = getThirdPartyRoots();
        if (roots.length === 0) throw new Error('No third-party extensions root configured');
        const thirdPartyRoot = roots[0];

        const targetPath = join(thirdPartyRoot, id);
        await rm(targetPath, { recursive: true, force: true });
    }
}
