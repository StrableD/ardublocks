import { ApiMap } from '../types';
import { Handler } from './handler';

export abstract class Server<API extends ApiMap> {
    constructor(
        private api: API,
        protected handler: Handler
    ) {}

    protected setupHandlers(routeHandlers: { [K in keyof API['routes']]: (payload: API['routes'][K]['req']) => Promise<API['routes'][K]['res']> }) {
        for (const routeKey in this.api.routes) {
            const route = this.api.routes[routeKey];
            this.handler.handle(
                {
                    prefix: this.api.prefix,
                    route: routeKey,
                    method: route.method
                },
                routeHandlers[routeKey]
            );
        }
    }

    protected handleData(type: string, data: string): void {
        this.handler.emit(type, data);
    }

    async stop(): Promise<void> {
        await this.handler.stop();
    }
}
