import { ApiMap, ApiRoute, Method } from '../link/types';
import { CatalogExtension } from './manifest';

export const ExtensionApi = {
    prefix: 'extension',
    routes: {
        list: { method: Method.GET } as ApiRoute<void, CatalogExtension[]>,
        reload: { method: Method.POST } as ApiRoute<void, void>
    }
} satisfies ApiMap;
