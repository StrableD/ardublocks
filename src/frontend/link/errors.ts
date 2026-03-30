export class BackendRequestError extends Error {
    requestId?: string;
    operation?: string;
}

export function toBackendRequestError(
    fallbackMessage: string,
    requestId?: string,
    operation?: string,
    error?: string
): BackendRequestError {
    const backendError = new BackendRequestError(error || fallbackMessage);
    backendError.requestId = requestId;
    backendError.operation = operation;
    return backendError;
}
