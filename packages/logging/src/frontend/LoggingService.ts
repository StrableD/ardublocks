import type { Service } from '@ardublocks/link/frontend/api';
import type { LogLevel } from '../api';

export interface LoggingService extends Service {
    log(level: LogLevel, message: string, meta?: Record<string, unknown>): Promise<void>;
    debug(message: string, meta?: Record<string, unknown>): Promise<void>;
    info(message: string, meta?: Record<string, unknown>): Promise<void>;
    warn(message: string, meta?: Record<string, unknown>): Promise<void>;
    error(message: string, meta?: Record<string, unknown>): Promise<void>;
}
