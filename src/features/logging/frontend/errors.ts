/**
 * Enumeration of frontend error codes.
 */
export enum FrontendErrorCode {
    //TODO: @Ronjar Here you can define some error codes you would like to have for the frontend (or should we have a error class for every feature?)
}

/**
 * Base error class for errors originating within the frontend application.
 */
export class FrontendError extends Error {
    /** Structured frontend error code. */
    readonly code: FrontendErrorCode;

    /**
     * Creates a new instance of {@link FrontendError}.
     *
     * @param code - The error code category.
     * @param message - Human-readable error message.
     */
    constructor(code: FrontendErrorCode, message: string) {
        super(message);
        this.name = 'FrontendError';
        this.code = code;
    }
}

