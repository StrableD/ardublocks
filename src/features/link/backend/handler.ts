import { ApiMap, ApiRoute } from '../types';

export interface Handler {
    emit(type: string, data: string): void;

    handle<API extends ApiMap, RouteKey extends keyof ApiMap['routes']>(
        req: {
            prefix: API['prefix'];
            route: RouteKey;
            method: API['routes'][RouteKey]['method'];
        },
        handler: (req: API['routes'][RouteKey]['req']) => Promise<API['routes'][RouteKey]['res']>
    ): void;

    stop(): Promise<void>;
}
