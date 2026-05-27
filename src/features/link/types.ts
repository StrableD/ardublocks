export type ApiMap = Readonly<{
    prefix: Path;
    routes: Readonly<Record<string, ApiRoute<unknown, unknown>>>;
}>;

export type ApiRoute<Req, Res> = Readonly<{
    method: Method;

    req: Req;
    res: Res;
}>;

type Path = string;

export enum Method {
    GET = 'GET',
    POST = 'POST'
}

export type ErrorInfo = {
    message: string;
    stack: unknown;
    correlationId: string;
    relatedRequestId: string;
    timestamp: string;
};
