export type ApiMap = {
    [route: string]: {
        req: unknown;
        res: unknown;
    };
};

export enum Method {
    GET = 'GET',
    POST = 'POST'
}
export type Route = {
    method: Method;
    name: string;
    arguments?: any[];
    handler: (request: any) => Promise<any>;
};

export type ReducedRoute = Omit<Route, 'handler'>;


export type ErrorInfo = {
    message: string,
    stack: any,
    correlationId: string,
    relatedRequestId: string,
    timestamp: string
}