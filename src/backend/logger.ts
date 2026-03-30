import winston from 'winston';

/**
 * Structured logger instance for the backend.
 * Uses Winston for JSON-formatted logs with environment-aware levels.
 * In development: debug level (verbose) in human-readable format to console
 * In production: info level (only important events) in JSON format to files
 */
export const logger = winston.createLogger({
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    format: winston.format.combine(winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }), winston.format.errors({ stack: true }), winston.format.json()),
    defaultMeta: { service: 'ardublocks-backend' },
    transports:
        // Console transport for immediate visibility
        process.env.NODE_ENV !== 'production'
            ? new winston.transports.Console({
                  format: winston.format.combine(
                      winston.format.colorize(),
                      winston.format.printf(({ level, message, timestamp, ...meta }) => {
                          const metaStr = Object.keys(meta).length ? JSON.stringify(meta) : '';
                          return `${timestamp} [${level}] ${message} ${metaStr}`.trim();
                      })
                  )
              })
            : [
                  new winston.transports.File({
                      filename: 'logs/error.log',
                      level: 'error',
                      format: winston.format.json()
                  }),
                  new winston.transports.File({
                      filename: 'logs/combined.log',
                      format: winston.format.json()
                  })
              ]
});

/**
 * Log levels used throughout the application:
 * - error: Operation failed, user-visible error, needs investigation
 * - warn: Recoverable issue, operation proceeds but with degradation
 * - info: Operation milestone, system state change (e.g., "Device connected")
 * - debug: Detailed flow information (e.g., "Starting compilation", "gRPC response received")
 */

export default logger;
