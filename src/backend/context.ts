import { AsyncLocalStorage } from 'async_hooks';
import { randomUUID } from 'crypto';

/**
 * Request context stored in AsyncLocalStorage.
 * Allows tracing a request across async boundaries without passing context through every function parameter.
 */
export interface RequestContext {
    correlationId: string;
    operation?: string; // e.g., "compile", "upload", "list_devices", "serial_open"
    startTime?: number; // epoch ms
}

/**
 * AsyncLocalStorage instance for request context.
 * Use `getContext()` to retrieve and `runWithContext()` to set context for an async scope.
 */
const asyncLocalStorage = new AsyncLocalStorage<RequestContext>();

/**
 * Default process-wide context used when no AsyncLocalStorage context is active.
 * Provides a stable correlationId instead of generating a new one on every call.
 */
const defaultContext: RequestContext = {
    correlationId: randomUUID(),
};

/**
 * Get the current request context (correlationId, operation, startTime).
 * Returns the active context if set, otherwise a stable default process-wide context.
 */
export function getContext(): RequestContext {
    const ctx = asyncLocalStorage.getStore();
    if (ctx) {
        return ctx;
    }
    // Fallback: return a stable default context when no AsyncLocalStorage context is active
    return defaultContext;
}

/**
 * Get only the correlationId from the current context.
 * Useful for attaching to log statements and error responses.
 */
export function getRequestId(): string {
    return getContext().correlationId;
}

/**
 * Run an async function within a specific request context.
 * All async operations within the function will have access to this context via getContext().
 */
export async function runWithContext<T>(
    context: RequestContext,
    fn: () => Promise<T>
): Promise<T> {
    return asyncLocalStorage.run(context, fn);
}

/**
 * Run a callback function within a specific request context.
 * Used for non-async callbacks that need access to request context.
 */
export function runWithContextSync<T>(context: RequestContext, fn: () => T): T {
    return asyncLocalStorage.run(context, fn);
}

export default { getContext, getRequestId, runWithContext, runWithContextSync };
