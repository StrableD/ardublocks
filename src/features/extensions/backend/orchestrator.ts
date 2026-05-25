import { readFile } from 'fs/promises';
import { ExtensionDiscoveryService } from './discovery';
import { loadExtension } from './loader';
import { ExtensionScreeningService } from './screening';
import { ExtensionRegistry } from '@/features/extensions/backend/registry';
import { logger } from '@/features/logging/logger';
import { CatalogExtension, ExtensionManifest } from '../manifest';
import { Extension } from '../sdk';

/**
 * Coordinates extension discovery and registration at backend startup.
 */
export class ExtensionBackendOrchestrator {
    private discovery = new ExtensionDiscoveryService();
    private screening = new ExtensionScreeningService();
    private registry = new ExtensionRegistry();

    /**
     * Discovers and registers all loadable extensions.
     */
    async processExtensions(): Promise<void> {
        this.registry.clear();

        const discovered = await this.discovery.discoverAll();
        for (const discoveredExtension of discovered) {
            try {
                const manifestRaw = await readFile(discoveredExtension.manifestPath, 'utf-8');
                const manifest = JSON.parse(manifestRaw) as ExtensionManifest;
                const extension: CatalogExtension = {
                    ...discoveredExtension,
                    manifest: manifest
                }
                try {
                    this.screening.screenEntry(extension);
                    loadExtension(this.registry, extension);
                } catch (error) {
                    logger.warn('Skipping extension during backend orchestration', {
                        extensionId: extension.manifest.id,
                        error: error instanceof Error ? error.message : String(error)
                    });
                }
            } catch (error) {
                logger.error(
                    'Skipping '
                )
            }
        }
    }

    listRegisteredCatalogExtensions(): CatalogExtension[] {
        return this.registry.list()
    }

    listLoadedExtensions(): Extension[] {
        return this.registry.list()
    }

    getRegisteredCatalogExtensionById(id: string): CatalogExtension | undefined {
        return this.registry.getById(id);
    }

    getLoadedExtensionById(id: string): Extension | undefined {
        return this.registry.getById(id);
    }
}