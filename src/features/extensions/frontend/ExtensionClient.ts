import { Client } from '@/features/link/frontend/Client';
import { CatalogExtension } from '../manifest';
import { Transport } from '@/features/link/frontend/transport';
import { Method } from '@/features/link/types';

export type ExtensionApi = {
    list: {
        req: void;
        res: { extensions: CatalogExtension[] };
    };
    reload: {
        req: void;
        res: void;
    };
};

export class ExtensionClient extends Client<ExtensionApi> {
    protected featurePrefix: string = 'extension';

    list(): Promise<CatalogExtension[]> {
        return this.call<'list'>({
            name: 'list',
            method: Method.GET
        }).then(res => res.data?.extensions || []);
    }

    reload(): Promise<void> {
        return this.call<'reload'>({
            name: 'reload',
            method: Method.POST
        }).then(res => res.data);
    }
}
