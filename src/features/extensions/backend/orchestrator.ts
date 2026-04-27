import { ExtensionDiscoveryService } from './discovery';
import { loadExtension } from './loader';
import { ExtensionScreeningService } from './screening';
import { ExtensionRegistry } from '@/features/extensions/registry';
import { logger } from '@/features/logging/logger';

/**
 * Coordinates extension discovery and registration at backend startup.
 */
export class ExtensionBackendOrchestrator {
    private discovery = new ExtensionDiscoveryService();
    private screening = new ExtensionScreeningService();

    /**
     * Discovers and registers all loadable extensions.
     */
    async processExtensions(): Promise<void> {
        const registry = ExtensionRegistry.getInstance();
        registry.clear();

        const discovered = await this.discovery.discoverAll();
        for (const extension of discovered) {
            try {
                this.screening.screen(extension);
                loadExtension(extension);
            } catch (error) {
                logger.warn('Skipping extension during backend orchestration', {
                    extensionId: extension.manifest.id,
                    error: error instanceof Error ? error.message : String(error)
                });
            }
        }
    }
}