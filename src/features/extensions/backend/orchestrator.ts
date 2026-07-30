import { readFile } from 'fs/promises';
import { ExtensionDiscoveryService } from './discovery';
import { loadExtension } from './loader';
import { ExtensionScreeningService } from './screening';
import { ExtensionRegistry } from '@/features/extensions/backend/registry';
import { logger } from '@/features/logging/backend';
import { CatalogExtension, ExtensionManifest } from '../manifest';
import { Extension } from '../sdk';
import { resolve } from 'path';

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

    listRegisteredCatalogExtensions(): CatalogExtension[] {
        return this.registry.list();
    }

    listLoadedExtensions(): Extension[] {
        return this.registry.list();
    }

    getRegisteredCatalogExtensionById(id: string): CatalogExtension | undefined {
        return this.registry.getById(id);
    }

    getLoadedExtensionById(id: string): Extension | undefined {
        const ext = this.registry.getById(id);
        if (ext === undefined) return undefined;
        return {
            activate: ext.activate,
            deactivate: ext.deactivate,
            contributes: ext.contributes
        };
    }

    async getLoadedExtensionBundleById(id: string): Promise<string | undefined> {
        const ext = this.registry.getById(id);
        if (ext === undefined) return undefined;

        const bundlePath = resolve(ext.rootPath, 'dist', 'index.js');
        const bundleSource = await readFile(bundlePath, 'utf-8');
        return ['const module = { exports: {} };', 'const exports = module.exports;', bundleSource, 'export default module.exports.default ?? module.exports;'].join('\n');
    }
}
