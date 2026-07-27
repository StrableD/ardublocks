import { type ApiMap, type ApiRoute, Method } from '@ardublocks/link';
import type { ExtensionCatalogEntry } from './manifest';

/**
 * Defines the API contract and routes for extension discovery, bundling, and reloading.
 *
 * @see {@link ApiMap}
 * @see {@link ApiRoute}
 */
export const ExtensionApi = {
    prefix: 'extension',
    routes: {
        /** Retrieves the list of all discovered extensions across builtin, first-party, and third-party locations. */
        list: { method: Method.GET } as ApiRoute<void, ExtensionCatalogEntry[]>,
        /** Reloads and re-scans the extension catalogs from disk. */
        reload: { method: Method.POST } as ApiRoute<void, void>,
        /** Fetches the bundled JavaScript source code for a specific extension by its identifier. */
        bundle: { method: Method.GET } as ApiRoute<{ id: string }, string>,
        install: { method: Method.POST } as ApiRoute<{ source: string, type: 'local' | 'zip' | 'git' }, void>,
        uninstall: { method: Method.POST } as ApiRoute<{ id: string }, void>
    }
} satisfies ApiMap;

export type ExtensionApi = typeof ExtensionApi;

