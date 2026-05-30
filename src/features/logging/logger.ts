import winston from 'winston';
import { existsSync, mkdirSync } from 'fs';

const isProduction = process.env.NODE_ENV === 'production';
const isTest = process.env.NODE_ENV === 'test';

// DISCUSSION: Can we use another logger for the frontend? Is winston a good choice for the frontend as well (maybe with HTTP transport to send the logs to the backend)? Or should we use an entirely different logging library for the frontend that is more lightweight and browser-friendly?
/**
 * Structured logger instance for the backend.
 * Uses Winston for JSON-formatted logs with environment-aware levels.
 * In development: debug level (verbose) in human-readable format to console
 * In production: info level (only important events) in JSON format to files
 */
export const logger = winston.createLogger({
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
                      winston.format.printf(({ level, message, timestamp, ...meta }) => {
                          const metaStr = Object.keys(meta).length ? JSON.stringify(meta) : '';
                          return `${timestamp} [${level}] ${message} ${metaStr}`.trim();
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
        logger.add(new winston.transports.Console({ silent: isTest, format: winston.format.simple() }));
        logger.warn('Failed to create logs directory, falling back to console logging', {
            error: err instanceof Error ? err.message : String(err)
        });
    }
}

/**
 * Log levels used throughout the application:
 * - error: Operation failed, user-visible error, needs investigation
 * - warn: Recoverable issue, operation proceeds but with degradation
 * - info: Operation milestone, system state change (e.g., "Device connected")
 * - debug: Detailed flow information (e.g., "Starting compilation", "gRPC response received")
 */

export default logger;
