/**
 * Represents the structure for defining API endpoints.
 * @param prefix - The base path for the API endpoints.
 * @param routes - A record of {@link ApiRoute} objects, keyed by their specific route paths.
 */
export type ApiMap = Readonly<{
    prefix: Path;
    routes: Readonly<Record<string, ApiRoute<unknown, unknown>>>;
}>;

/**
 * Represents the structure of an API route, including the HTTP method, request, and response types.
 * @param method - The HTTP method for the API route (e.g., GET, POST).
 * @param req - The type of the request payload expected by the API route.
 * @param res - The type of the response payload returned by the API route.
 */
export type ApiRoute<Req, Res> = Readonly<{
    method: Method;

    req: Req;
    res: Res;
}>;

/**
 * Represents a string path used for defining API endpoints and routes.
 */
type Path = string;

/**
 * Enumerates the supported HTTP methods for API routes, currently including GET and POST.
 */
export enum Method {
    GET = 'GET',
    POST = 'POST'
}

/**
 * Represents the structure of error information that can be used for logging and debugging purposes.
 * @param message - A descriptive message about the error.
 * @param stack - The stack trace or additional details about the error, which can be of any type.
 * @param correlationId - A unique identifier for correlating this error with specific requests or operations.
 * @param relatedRequestId - An identifier for the related request that may have caused this error, useful for tracing.
 * @param timestamp - The timestamp indicating when the error occurred, formatted as a string.
 */
export type ErrorInfo = {
    message: string;
    stack: unknown;
    correlationId: string;
    relatedRequestId: string;
    timestamp: string;
};
