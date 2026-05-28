export type * from './types';

/**
 * Gets the default backend API URL based on environment variables and development settings.
 * @returns The default backend API URL as a string.
 */
export function getDefaultBackendApiUrl() { //DISCUSSION: Is this the right place for this function? Should it be in a separate utility file?
    if (process.env.BACKEND_API_URL) {
        if (process.env.NODE_ENV === 'development' && process.env.PORT) {
            const url = new URL(process.env.BACKEND_API_URL);
            url.port = process.env.PORT;
            return `${url.toString().replace(/\/$/, '')}/api`;
        }
        return `${process.env.BACKEND_API_URL.replace(/\/$/, '')}/api`;
    }
    if (process.env.NODE_ENV === 'development' && process.env.PORT) {
        return `http://localhost:${process.env.PORT}/api`;
    }
    return 'http://localhost:3001/api';
}
