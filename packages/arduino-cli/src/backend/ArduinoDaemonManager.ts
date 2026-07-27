import { type ChildProcess, spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';

/**
 * Configuration options for initializing {@link ArduinoDaemonManager}.
 */
export type ArduinoDaemonOptions = {
    /** The path to the arduino-cli executable (default: './bin/arduino-cli'). */
    cliPath?: string;
    /** The port for the gRPC daemon server (default: 50051). */
    port?: number;
    /** The host for the gRPC daemon server (default: '127.0.0.1'). */
    host?: string;
};

/**
 * Manages the Arduino CLI daemon process lifecycle.
 * Handles starting the daemon child process, verifying port readiness, and performing graceful termination.
 */
export class ArduinoDaemonManager {
    private daemonProcess: ChildProcess | null = null;
    private readonly cliPath: string;
    private readonly port: number;
    private readonly host: string;

    /**
     * Initializes the Arduino daemon manager.
     * @param options - Configuration options for the daemon manager, including the path to the arduino-cli binary, gRPC port, and host. Defaults are provided for all options.
     */
    constructor(options: ArduinoDaemonOptions = {}) {
        // Default to the packaged arduino-cli binary
        this.cliPath = options.cliPath || path.join(__dirname, 'bin', 'arduino-cli');
        this.port = options.port || 50051;
        this.host = options.host || '127.0.0.1';
    }

    /**
     * Start the Arduino CLI daemon process.
     * @returns Promise that resolves when the daemon is ready to accept connections
     */
    async start(): Promise<void> {
        if (this.daemonProcess) {
            return;
        }

        return new Promise((resolve, reject) => {
            let resolved = false;

            try {
                this.daemonProcess = spawn(this.cliPath, ['daemon', '--port', this.port.toString()], {
                    stdio: ['inherit', 'ignore', 'ignore'], // Ignore stdio to prevent hanging
                    detached: true,
                    env: process.env
                });

                // Handle process errors
                this.daemonProcess.on('error', err => {
                    this.daemonProcess = null;
                    if (!resolved) {
                        resolved = true;
                        reject(new Error(`Failed to start Arduino CLI daemon: ${err.message}`));
                    }
                });

                this.daemonProcess.on('exit', (code, _signal) => {
                    this.daemonProcess = null;
                    if (!resolved) {
                        resolved = true;
                        reject(new Error(`Arduino CLI daemon exited unexpectedly with code ${code}`));
                    }
                });

                // Since we're using stdio: 'ignore', we can't watch stdout for the ready message
                // We'll rely solely on port checking
                // Wait for the daemon to be ready by checking the port
                // Give the process a small initial delay to start
                setTimeout(() => {
                    this.waitForPort()
                        .then(() => {
                            if (!resolved) {
                                resolved = true;
                                resolve();
                            }
                        })
                        .catch(err => {
                            if (!resolved) {
                                resolved = true;
                                reject(err);
                            }
                        });
                }, 1500); // Wait 1.5 seconds before starting port checks
            } catch (err) {
                if (!resolved) {
                    resolved = true;
                    reject(err);
                }
            }
        });
    }

    /**
     * Wait for the gRPC port to become available.
     * Polls the port with exponential backoff.
     * @param maxAttempts - Maximum number of attempts before giving up (default: 50)
     * @param initialDelay - Initial delay between attempts in milliseconds (default: 200)
     * @returns Promise that resolves when the port is accepting connections, or rejects if it fails after max attempts
     * @internal
     */
    private async waitForPort(maxAttempts: number = 50, initialDelay: number = 200): Promise<void> {
        if (this.daemonProcess === null) {
            return Promise.reject(new Error('Arduino CLI daemon process is not running'));
        }
        let attempt = 0;
        let delay = initialDelay;

        while (attempt < maxAttempts) {
            const isReady = await this.checkPort();
            if (isReady) {
                return;
            }

            attempt++;
            await new Promise(resolve => setTimeout(resolve, delay));
            delay = Math.min(delay * 1.2, 1000); // Slower exponential backoff, max 1s
        }

        throw new Error(`Arduino CLI daemon did not become ready after ${maxAttempts} attempts. ` + `Port ${this.port} is not responding.`);
    }

    /**
     * Check if the gRPC port is accepting connections.
     * @returns Promise that resolves to true if the port is accepting connections, or false otherwise
     * @internal
     */
    private checkPort(): Promise<boolean> {
        return new Promise(resolve => {
            const socket = new net.Socket();
            const timeout = 500;

            socket.setTimeout(timeout);
            socket.once('connect', () => {
                socket.destroy();
                resolve(true);
            });

            socket.once('timeout', () => {
                socket.destroy();
                resolve(false);
            });

            socket.once('error', () => {
                socket.destroy();
                resolve(false);
            });

            socket.connect(this.port, this.host);
        });
    }

    /**
     * Stop the Arduino CLI daemon process.
     * Attempts a graceful shutdown first, then force kills if it doesn't exit within a reasonable time.
     * @returns Promise that resolves when the process has been stopped
     */
    async stop(): Promise<void> {
        return new Promise(resolve => {
            if (!this.daemonProcess) {
                resolve();
                return;
            }
            const process = this.daemonProcess;
            this.daemonProcess = null;

            // Set a timeout to force kill if graceful shutdown fails
            const killTimeout = setTimeout(() => {
                process.kill('SIGKILL');
            }, 5000);

            process.once('exit', () => {
                clearTimeout(killTimeout);
                resolve();
            });

            // Try graceful shutdown first
            process.kill('SIGTERM');
        });
    }

    /**
     * Check if the daemon is currently running.
     * @returns True if the daemon is running, false otherwise.
     */
    isRunning(): boolean {
        return this.daemonProcess !== null && !this.daemonProcess.killed;
    }
}
