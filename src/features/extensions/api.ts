import { ApiMap, ApiRoute, Method } from '../link/types';
import { ExtensionCatalogEntry } from './manifest';

export const ExtensionApi = {
    prefix: 'extension',
    routes: {
        list: { method: Method.GET } as ApiRoute<void, ExtensionCatalogEntry[]>,
        reload: { method: Method.POST } as ApiRoute<void, void>,
        bundle: { method: Method.GET } as ApiRoute<{ id: string }, string>,
        install: { method: Method.POST } as ApiRoute<{ source: string, type: 'local' | 'zip' | 'git' }, void>,
        uninstall: { method: Method.POST } as ApiRoute<{ id: string }, void>
    }
} satisfies ApiMap;
