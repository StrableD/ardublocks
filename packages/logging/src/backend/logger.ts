import { existsSync, mkdirSync } from 'node:fs';
import winston from 'winston';

const isProduction = process.env.NODE_ENV === 'production';
const isTest = process.env.NODE_ENV === 'test';

/**
 * Structured logger instance for the backend.
 * Uses Winston for JSON-formatted logs with environment-aware levels.
 * In development: debug level (verbose) in human-readable format to console
 * In production: info level (only important events) in JSON format to files
 */
const baseLogger = winston.createLogger({
    level: isProduction ? 'info' : 'debug',
    format: winston.format.combine(winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }), winston.format.errors({ stack: true }), winston.format.json()),
    defaultMeta: { service: 'ardublocks-backend' },
    transports:
        // Console transport for immediate visibility
        !isProduction
            ? new winston.transports.Console({
                  silent: isTest,
                  format: winston.format.combine(
                      winston.format.cli(),
                      winston.format.printf(({ level, message, timestamp, origin, ...meta }) => {
                          const metaStr = Object.keys(meta).length ? JSON.stringify(meta) : '';
                          return `${timestamp} {${origin}} [${level}] ${message} ${metaStr}`.trim();
                      })
                  )
              })
            : [
                  new winston.transports.File({
                      filename: 'error.log',
                      dirname: 'logs',
                      level: 'error',
                      format: winston.format.json(),
                      handleExceptions: true,
                      handleRejections: true
                  }),
                  new winston.transports.File({
                      filename: 'combined.log',
                      dirname: 'logs',
                      format: winston.format.json()
                  })
              ]
});

// Ensure logs directory exists when running in production so file transports can write
if (isProduction) {
    const logsDir = 'logs';
    try {
        if (!existsSync(logsDir)) {
            mkdirSync(logsDir, { recursive: true });
        }
    } catch (err) {
        // If creation fails, fallback to console-only logging by adding a console transport
        baseLogger.add(new winston.transports.Console({ silent: isTest, format: winston.format.simple() }));
        baseLogger.warn('Failed to create logs directory, falling back to console logging', {
            error: err instanceof Error ? err.message : String(err)
        });
    }
}

/**
 * Primary logger instance for backend operations with origin tag `backend`.
 */
export const logger = baseLogger.child({ origin: 'backend' });

/**
 * Dedicated logger instance for ingested frontend messages with origin tag `frontend`.
 */
export const frontendLogger = baseLogger.child({ origin: 'frontend' });
