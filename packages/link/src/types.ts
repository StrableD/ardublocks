/**
 * Represents the schema structure for defining feature API endpoint maps.
 */
export type ApiMap = Readonly<{
    /** The base path prefix for all endpoints under this API (e.g. `'arduino'`, `'device'`). */
    prefix: Path;
    /** A dictionary of {@link ApiRoute} descriptors, keyed by route name. */
    routes: Readonly<Record<string, ApiRoute<unknown, unknown>>>;
}>;

/**
 * Represents the definition and contract of a single API route.
 *
 * @typeParam Req - The type of the request payload expected by the route.
 * @typeParam Res - The type of the response payload returned by the route.
 */
export type ApiRoute<Req, Res> = Readonly<{
    /** The HTTP method used for the route (GET or POST). */
    method: Method;

    /** Type phantom representing the request payload. */
    req: Req;
    /** Type phantom representing the response payload. */
    res: Res;
}>;

/**
 * String representing a path or route identifier.
 */
export type Path = string;

/**
 * Enumerates the supported HTTP transport methods for API routes.
 */
export enum Method {
    /** HTTP GET method (read operations). */
    GET = 'GET',
    /** HTTP POST method (mutations and remote procedure calls). */
    POST = 'POST'
}

/**
 * Represents structured error metadata serialized and passed between processes or logged.
 */
export type ErrorInfo = {
    /** Human-readable error message. */
    message: string;
    /** Captured error stack trace or error details. */
    stack: unknown;
    /** Unique identifier for tracing the operation across async boundaries. */
    correlationId: string;
    /** ID of the originating client request that triggered the error. */
    relatedRequestId: string;
    /** ISO 8601 formatted timestamp string of when the error occurred. */
    timestamp: string;
};

