import { ApiMap, ApiRoute, Method } from '../link/types';
import { ExtensionCatalogEntry } from './manifest';

export const ExtensionApi = {
    prefix: 'extension',
    routes: {
        list: { method: Method.GET } as ApiRoute<void, ExtensionCatalogEntry[]>,
        reload: { method: Method.POST } as ApiRoute<void, void>,
        bundle: { method: Method.GET } as ApiRoute<{ id: string }, string>
    }
} satisfies ApiMap;
