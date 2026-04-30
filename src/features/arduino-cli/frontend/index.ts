import { ArduinoServiceClient } from './ArduinoServiceClient';
import { IpcArduinoClient } from './IpcArduinoClient';
import { HttpArduinoClient } from './HttpArduinoClient';

/**
 * Detects the runtime environment and creates the appropriate Arduino service client.
 */
export const createArduinoServiceClient = async (): Promise<ArduinoServiceClient> => {
    // Check if running in Electron by looking for the exposed electron object
    const isElectron = Boolean(typeof window !== 'undefined' && window.electron);

    if (isElectron) {
        console.log('Creating IPC Arduino client for Electron');
        return new IpcArduinoClient();
    } else {
        console.log('Creating HTTP Arduino client for web');
        // For web, use default backend URLs
        // These can be overridden by setting window variables before app init
        const backendUrl = window.__BACKEND_URL__ || 'http://localhost:3001';
        const wsUrl = window.__BACKEND_WS_URL__ || 'ws://localhost:3001';
        return new HttpArduinoClient(backendUrl, wsUrl);
    }
};

export { ArduinoClient } from './ArduinoClient';
export { ArduinoServiceClient, IpcArduinoClient, HttpArduinoClient };
export type { Board, Port } from '@/features/arduino-cli/backend/ArduinoService';
