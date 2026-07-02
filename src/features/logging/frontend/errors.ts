export enum FrontendErrorCode {
    //TODO: @Ronjar Here you can define some error codes you would like to have for the frontend (or should we have a error class for every feature?)
}

export class FrontendError extends Error {
    readonly code: FrontendErrorCode;

    constructor(code: FrontendErrorCode, message: string) {
        super(message);
        this.name = 'FrontendError';
        this.code = code;
    }
}
