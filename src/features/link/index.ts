import type { RuntimeEnvironment } from '@/contracts/types/electron';
export type * from './types';

function getRuntimeEnvironment(): RuntimeEnvironment {
    const browserWindow = typeof window !== 'undefined'
        ? (window as Window & {
            __ARDUBLOCKS_ENV__?: RuntimeEnvironment;
            electron?: {
                env?: RuntimeEnvironment;
            };
        })
        : undefined;

    const electronEnv = browserWindow?.electron?.env;
    const browserEnv = browserWindow?.__ARDUBLOCKS_ENV__;
    const processEnv = typeof process !== 'undefined' ? process.env : undefined;

    return {
        BACKEND_API_URL: electronEnv?.BACKEND_API_URL ?? browserEnv?.BACKEND_API_URL ?? processEnv?.BACKEND_API_URL,
        NODE_ENV: electronEnv?.NODE_ENV ?? browserEnv?.NODE_ENV ?? processEnv?.NODE_ENV,
        PORT: electronEnv?.PORT ?? browserEnv?.PORT ?? processEnv?.PORT
    };
}

/**
 * Gets the default backend API URL based on environment variables and development settings.
 * @returns The default backend API URL as a string.
 */
export function getDefaultBackendApiUrl() { //DISCUSSION: Is this the right place for this function? Should it be in a separate utility file?
    const env = getRuntimeEnvironment();

    if (env.BACKEND_API_URL) {
        if (env.NODE_ENV === 'development' && env.PORT) {
            const url = new URL(env.BACKEND_API_URL);
            url.port = env.PORT;
            return `${url.toString().replace(/\/$/, '')}/api`;
        }
        try {
            const url = new URL(env.BACKEND_API_URL);
            return `${url.toString().replace(/\/$/, '')}/api`;
        } catch {
            const normalized = env.BACKEND_API_URL.replace(/\/$/, '');
            return `http://localhost:${normalized}/api`;
        }
    }
    if (env.NODE_ENV === 'development' && env.PORT) {
        return `http://localhost:${env.PORT}/api`;
    }
    return 'http://localhost:3001/api';
}
