import { ApiMap, ApiRoute } from "../types";

export interface Transport {
    request<API extends ApiMap, RouteKey extends keyof ApiMap['routes']>(req: {
        prefix: API['prefix'];
        route: RouteKey;
        method: API['routes'][RouteKey]['method'];
        body?: API['routes'][RouteKey]['req'];
    }): Promise<API['routes'][RouteKey]['res'] extends ApiRoute<unknown, infer Res> ? Res : never>;

    handleEmits(type: string, onData: (data: string) => void): void;
}