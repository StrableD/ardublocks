import { existsSync, mkdirSync, PathLike, readdirSync, writeFileSync } from 'fs';
import path from 'path';
import { tmpdir } from 'os';
import ArduinoService from './ArduinoService';
import { ArduinoDaemonManager } from './ArduinoDaemonManager';
import * as protoLoader from '@grpc/proto-loader';
import * as grpc from '@grpc/grpc-js';
import {
    ProtoGrpcType,
    ArduinoCoreServiceClient,
    BoardInfo,
    SerialOptions,
    Instance,
    BuilderResult,
    MonitorRequest,
    Board,
    Port,
    MonitorResponse,
    Library,
    Platform
} from './types';
import { logger } from '@/features/logging/backend';
import { SerialDataCallback } from '../types';

/**
 * A gRPC client implementation of the ArduinoService for desktop platforms.
 * This class communicates with the Arduino CLI gRPC server to perform various operations
 * such as initializing the service, getting version information, listing boards,
 * compiling code, uploading code, and managing serial communication.
 * @see {@link ArduinoService}
 */
class CliArduinoGrpcClient extends ArduinoService {
    private address: string;
    private protoDir: string;
    private client: ArduinoCoreServiceClient | null;
    private instance: Instance | null;
    private serialConnection: grpc.ClientDuplexStream<MonitorRequest, MonitorResponse> | null = null;
    private serialIsReady: boolean = false;
    private daemonManager: ArduinoDaemonManager;
    private currentExecute: Promise<unknown> = new Promise(() => {});

    /**
     * Creates an instance of CliArduinoGrpcClient.
     * This sets the options for the gRPC client communication.
     * If an option is not provided, a default value is used.
     * @param options - The {@link SerialOptions} and {@link CliOptions} to use for the communication with the gRPC server.
     */
    constructor(options?: SerialOptions & CliOptions) {
        super();
        this.options = { serialPort: '', baudRate: 9600 };
        if (options?.serialPort) this.options.serialPort = options.serialPort;
        if (options?.baudRate) this.options.baudRate = options.baudRate;
        this.address = options?.address || `localhost:50051`;
        this.protoDir = options?.protoDir || path.join(__dirname, 'proto');
        this.client = null;

        // Initialize daemon manager with the packaged CLI
        const port = options?.address ? parseInt(options.address.split(':')[1]) : 50051;
        this.daemonManager = new ArduinoDaemonManager({
            cliPath: path.join(__dirname, 'bin', 'arduino-cli'),
            port: port
        });
        this.instance = null;
    }

    /**
     * Loads the proto files from the specified directory and returns the gRPC object.
     * The directory structure is expected to match the package definitions used in the Arduino CLI gRPC server.
     * @returns The {@link grpc.GrpcObject} loaded with the definitions from the proto files.
     * @internal
     */
    private loadProtoFiles(): grpc.GrpcObject {
        const commandDir = path.join(this.protoDir, 'cc', 'arduino', 'cli', 'commands', 'v1');
        const statusDir = path.join(this.protoDir, 'google', 'rpc');
        if (!existsSync(statusDir)) throw new Error(`Proto files not found in ${this.protoDir}`);
        if (!existsSync(commandDir)) throw new Error(`Proto files not found in ${this.protoDir}`);

        const commandProtoFile = readdirSync(commandDir)
            .filter(file => file.endsWith('.proto'))
            .map(file => path.join(commandDir, file));

        const statusProtoFile = readdirSync(statusDir)
            .filter(file => file.endsWith('.proto'))
            .map(file => path.join(statusDir, file));

        const protoFiles = commandProtoFile.concat(statusProtoFile);

        const packageDefinition = protoLoader.loadSync(protoFiles, {
            keepCase: true,
            longs: String,
            enums: String,
            defaults: true,
            oneofs: true,
            includeDirs: [this.protoDir]
        });
        return grpc.loadPackageDefinition(packageDefinition);
    }

    /**
     * Initializes the gRPC client to the given address.
     * Then it creates a new instance in the Arduino CLI and initializes it.
     * Finally, it updates the index and re-initializes the instance to ensure it's ready for use.
     * @param options - The {@link SerialOptions} and {@link CliOptions} to use for the communication with the gRPC server. This will override any options set in the constructor.
     * @returns  A {@link Promise} that resolves when the initialization is complete.
     * @override
     */
    async init(options?: SerialOptions & CliOptions): Promise<void> {
        if (options?.serialPort) this.options.serialPort = options.serialPort;
        if (options?.baudRate) this.options.baudRate = options.baudRate;

        // Start the Arduino CLI daemon if not already running
        if (!this.daemonManager.isRunning()) {
            logger.info('Starting Arduino CLI daemon');
            try {
                await this.daemonManager.start();
            } catch (err) {
                throw new Error(`Failed to start Arduino CLI daemon: ${err}`);
            }
        }

        const root = this.loadProtoFiles() as unknown as ProtoGrpcType;

        const api = root.cc.arduino.cli.commands.v1;

        this.client = new api.ArduinoCoreService(this.address, grpc.credentials.createInsecure(), {
            'grpc.max_send_message_length': 512 * 1024 * 1024,
            'grpc.max_receive_message_length': 512 * 1024 * 1024,
            'grpc.primary_user_agent': 'arduino-desktop-app'
        });

        try {
            this.instance = await this.getInstance();
        } catch (err) {
            throw new Error(`Failed to connect to Arduino CLI gRPC server. Please ensure that the Arduino CLI is running with gRPC enabled.\n${err}`);
        }
    }

    /**
     * Performs a unary gRPC call to the specified method with the given request data as a resolvable promise.
     * The method handles success and error responses using the provided callbacks.
     * @typeParam RequestType - The type of the request data as specified in the proto definition for the {@link grpc.ClientUnaryCall}.
     * @typeParam ResponseType - The type of the response data as specified in the proto definition for the {@link grpc.ClientUnaryCall}.
     * @typeParam Response - The type of the final response after processing.
     * @param method - The {@link UnaryMethod} of the client to call. Has to be a {@link grpc.ClientUnaryCall}.
     * @param requestData - The data to send in the request with the {@link grpc.ClientUnaryCall}.
     * @param onSuccess - The callback to handle the response on success. This should return the desired response data.
     * @param onError - The callback to handle the error on failure.
     * @returns - A promise that resolves to the response data on success or rejects with an error on failure.
     * @internal
     */
    private unaryCall<RequestType, ResponseType, Response>(
        method: UnaryMethod<RequestType, ResponseType>,
        requestData: RequestType,
        onSuccess: (response: ResponseType) => Response,
        onError: (err: grpc.ServiceError) => Error = err => err
    ): Promise<Response> {
        const call = new Promise<Response>((resolve, reject) => {
            method.call(this.client, requestData, (err, response) => {
                if (err) {
                    return reject(onError(err));
                }
                if (response) {
                    return resolve(onSuccess(response));
                }
            });
        });
        this.currentExecute = this.currentExecute.then(() => call);
        return call;
    }

    /**
     * Performs a streaming gRPC call to the specified method with the given request data as a resolvable promise.
     * The stream delivers multiple responses over time that are handled by the provided success callback.
     * The method handles success and error responses using the provided callbacks.
     * @typeParam RequestType - The type of the request data as specified in the proto definition for the {@link grpc.ClientUnaryCall}.
     * @typeParam ResponseType - The type of the response data as specified in the proto definition for the {@link grpc.ClientUnaryCall}.
     * @param method - The {@link UnaryMethod} of the client to call. Has to be a {@link grpc.ClientReadableStream}.
     * @param requestData - The data to send in the request with the {@link grpc.ClientReadableStream}.
     * @param onSuccess - The callback to handle each response data received from the stream.
     * @param metadata - Optional {@link grpc.Metadata} to send with the stream request.
     * @param onEnd - The callback to handle the end of the stream. This defaults to a no-op.
     * @param onError - The callback to handle errors from the stream. This defaults to a function that returns the error as is.
     * @returns - A promise that resolves when the stream ends or rejects on error.
     * @internal
     */
    private streamCall<RequestType, ResponseType>(
        method: StreamMethod<RequestType, ResponseType>,
        requestData: RequestType,
        onSuccess: (response: ResponseType) => void,
        metadata?: grpc.Metadata,
        onEnd?: () => void,
        onError?: (err: grpc.ServiceError | Error) => Error
    ): Promise<void> {
        const call = new Promise<void>((resolve, reject) => {
            if (!metadata) metadata = new grpc.Metadata();
            if (!onEnd) onEnd = () => {};
            const handleError = onError ?? ((err: grpc.ServiceError | Error) => err);
            const stream = method.call(this.client, requestData, metadata);
            stream.on('data', (response: ResponseType) => {
                try {
                    onSuccess(response);
                } catch (err) {
                    reject(err as Error);
                }
            });
            stream.on('error', err => {
                try {
                    reject(handleError(err));
                } catch (handlerError) {
                    reject(handlerError as Error);
                }
            });
            stream.on('end', () => {
                try {
                    if (onEnd) {
                        onEnd();
                    }
                    resolve();
                } catch (err) {
                    reject(err as Error);
                }
            });
        });
        this.currentExecute = this.currentExecute.then(() => call);
        return call;
    }

    /**
     * Creates, initializes, and returns a new instance from the Arduino CLI gRPC server.
     * This method handles the necessary steps to ensure the instance is ready for use,
     * including updating the index and re-initializing the instance.
     * Without a valid instance most operations will fail!
     * @returns - The {@link Instance} created and initialized as resolvable promise.
     * @internal
     */
    private async getInstance(): Promise<Instance> {
        if (!this.client) throw new Error('Client not initialized');
        const instance = await this.unaryCall(this.client.create, {}, response => response?.instance);
        if (!instance) throw new Error('Failed to create instance');

        await this.initializeInstance(instance);
        try {
            await this.updateIndex(instance);
            await this.initializeInstance(instance);
        } catch (err) {
            logger.warn('Failed to update index or re-initialize instance. This should not be fatal, but the newest information may not be available.', { error: err });
        }

        return instance;
    }

    /**
     * A helper method to initialize the given instance.
     * This method streams the initialization progress and logs relevant information.
     * @param instance - The {@link Instance} to initialize.
     * @returns - A promise that resolves when the initialization is complete.
     * @internal
     */
    private async initializeInstance(instance: Instance): Promise<void> {
        if (!this.client) throw new Error('Client not initialized');
        return this.streamCall(
            this.client.init,
            { instance: instance },
            response => {
                if (response.error) {
                    logger.error('Instance initialization error:', response.error);
                } else if (response.init_progress) {
                    const process = response.init_progress;
                    if (process.download_progress) {
                        if (process.download_progress.start) {
                            logger.debug('Init download started', {
                                label: process.download_progress.start.label
                            });
                        } else if (process.download_progress.update) {
                            logger.debug('Init download progress', {
                                downloaded: process.download_progress.update.downloaded,
                                totalSize: process.download_progress.update.total_size
                            });
                        } else if (process.download_progress.end) {
                            logger.debug('Init download completed', {
                                success: process.download_progress.end.success
                            });
                        }
                    } else if (process.task_progress) {
                        logger.debug('Init task progress', {
                            percent: process.task_progress.percent,
                            message: process.task_progress.message
                        });
                    }
                } else if (response.profile) {
                    logger.info('Instance initialized with profile', {
                        name: response.profile.name,
                        fqbn: response.profile.fqbn,
                        port: response.profile.port,
                        portConfig: response.profile.port_config,
                        programmer: response.profile.programmer,
                        protocol: response.profile.protocol
                    });
                }
            },
            undefined,
            () => logger.info('Instance initialization completed')
        );
    }

    /**
     * A helper method to update the index for the given instance.
     * This method streams the index update progress and logs relevant information.
     * @param instance - The {@link Instance} to update the index for.
     * @returns - A promise that resolves when the index update is complete.
     * @internal
     */
    private async updateIndex(instance: Instance): Promise<void> {
        if (!this.client) throw new Error('Client not initialized');
        return this.streamCall(this.client.updateIndex, { instance: instance }, response => {
            if (response.download_progress) {
                const process = response.download_progress;
                if (process.start) {
                    logger.debug('Index download started', { label: process.start.label });
                } else if (process.update) {
                    logger.debug('Index download progress', {
                        downloaded: process.update.downloaded,
                        totalSize: process.update.total_size
                    });
                } else if (process.end) {
                    logger.debug('Index download completed', { success: process.end.success });
                }
            } else if (response.result) {
                logger.info(
                    'Index update result:',
                    response.result.updated_indexes.map(idx => idx.index_url + ' - ' + idx.status.toLowerCase())
                );
            }
        });
    }

    /**
     * Checks if the Arduino service is ready for use.
     * The implementation should return true if the service has been successfully initialized and is ready to handle requests, false otherwise.
     * @returns True if the service is ready, false otherwise.
     * @override
     */
    isReady(): boolean {
        return this.instance != null && this.client != null;
    }

    /**
     * Gets the version of the Arduino CLI.
     * This method performs a unary gRPC call to retrieve the version information.
     * @returns A promise that resolves to the version string.
     * @override
     */
    async getVersion(): Promise<string> {
        if (!this.client) throw new Error('Version service not available');
        return this.unaryCall(this.client.version, {}, response => response?.version || 'unknown');
    }

    /**
     * Lists the connected Arduino boards.
     * This method performs a unary gRPC call to retrieve information about all connected boards.
     * The matching field is empty if the board is not recognized.
     * @returns A promise that resolves to an array of {@link BoardInfo} objects.
     * @override
     */
    async listBoards(): Promise<BoardInfo[]> {
        if (!this.client) throw new Error('Board service not available');
        return this.unaryCall(this.client.boardList, { instance: this.instance, skip_cloud_api_for_board_detection: true, timeout: 200 }, response => {
            if (response?.warnings && response.warnings.length > 0) {
                logger.warn('Board list warnings:', response.warnings);
            }
            const boards: BoardInfo[] = (response?.ports || []).map(entry => {
                logger.debug('Board port entry discovered', { entry });
                return {
                    port: entry.port?.address,
                    hardware_id: entry.port?.hardware_id,
                    protocol: entry.port?.protocol_label,
                    properties: entry.port?.properties,
                    matching: (entry.matching_boards || []).map(b => ({ name: b.name, fqbn: b.fqbn }))
                };
            });
            return boards;
        });
    }

    /**
     * Installs the specified platform using the Arduino CLI.
     * The implementation should handle the installation process and ensure the platform is available for use.
     * @param platformId - The id of the platform to install (e.g. arduino:avr)
     * @returns A {@link Promise} that resolves when the platform is installed.
     * @override
     */
    async installPlatform(platform_id: string): Promise<void> {
        if (!this.client) throw new Error('Platform installation service not available');
        const [platform_package, architecture] = platform_id.split(':');
        await this.streamCall(this.client.platformInstall, { instance: this.instance, platform_package, architecture }, response => {
            if (response.result) {
                logger.info('Platform installation result:', response.result);
            } else if (response.task_progress) {
                logger.debug('Platform installation progress', {
                    percent: response.task_progress.percent,
                    message: response.task_progress.message
                });
            } else {
                logger.debug('Platform installation response', { response });
            }
        });
    }

    /**
     * Lists the installed Arduino boards.
     * The implementation should return information about all boards for which the platform is installed.
     * The matching field contains all board definitions available for the installed platforms.
     * @returns A {@link Promise} that resolves to an array of {@link Board} objects.
     * @override
     */
    listInstalledBoards(): Promise<Board[]> {
        if (!this.client) throw new Error('Installed board service not available');
        return this.unaryCall(this.client.boardListAll, { instance: this.instance }, response => {
            if (response?.boards) {
                const boards: Board[] = response.boards.map(b => ({
                    name: b.name,
                    fqbn: b.fqbn
                }));
                return boards;
            } else {
                return [];
            }
        });
    }

    /**
     * A helper method to create a new temporary sketch file.
     * This method uses the gRPC client to request a new sketch creation from the Arduino CLI.
     * This can be used to prepare a sketch file for compilation.
     * @returns A {@link Promise} that resolves to the path of the new sketch's main file.
     * @internal
     */
    private async newSketch(): Promise<string> {
        if (!this.client) throw new Error('Sketch service not available');
        const tmpSketchPath = path.join(tmpdir(), `sketches`);
        mkdirSync(tmpSketchPath, { recursive: true });
        return new Promise((resolve, reject) => {
            this.unaryCall(
                this.client!.newSketch /* eslint-disable-line @typescript-eslint/no-non-null-assertion */,
                {
                    sketch_name: 'sketch_' + Date.now(),
                    sketch_dir: tmpSketchPath,
                    overwrite: true
                },
                response => {
                    logger.info('New sketch created at:', tmpSketchPath);
                    if (response?.main_file) {
                        logger.debug('Sketch main file created', { mainFile: response.main_file });
                        resolve(response.main_file);
                    } else {
                        reject(new Error('Failed to create new sketch'));
                    }
                }
            ).catch(reject);
        });
    }

    /**
     * Compiles the given Arduino code for the specified board.
     * This method creates a temporary sketch file for the code, compiles it using the Arduino CLI,
     * and returns the path to the compiled build.
     * The compilation progress and results are logged.
     * @param code - The code of the sketch generated by the frontend from the blocks.
     * @param board - The {@link Board} the sketch should be compiled for, including the fqbn.
     * @returns A {@link Promise} that resolves to the path of the sketch containing the compiled build.
     * @override
     */
    async compileCode(code: string, board: Board): Promise<string> {
        if (!this.client) throw new Error('Compile service not available');

        const tmpSketchPath = await this.newSketch();

        writeFileSync(tmpSketchPath, code, { encoding: 'utf-8' });

        const tmpBuildPath = path.join(path.dirname(tmpSketchPath), 'build');
        logger.debug('Temporary build path prepared', { buildPath: tmpBuildPath });
        if (!existsSync(tmpBuildPath)) {
            mkdirSync(tmpBuildPath, { recursive: true });
        }

        const output = await new Promise<BuilderResult>((resolve, reject) => {
            this.streamCall(
                this.client!.compile /* eslint-disable-line @typescript-eslint/no-non-null-assertion */,
                {
                    instance: this.instance,
                    fqbn: board.fqbn,
                    verbose: true,
                    export_binaries: true,
                    sketch_path: tmpSketchPath,
                    build_path: tmpBuildPath
                },
                response => {
                    if (response.result) {
                        resolve(response.result);
                    } else if (response.progress) {
                        logger.debug('Compile progress update', {
                            percent: response.progress.percent,
                            message: response.progress.message
                        });
                    }
                },
                undefined,
                () => reject(new Error('Compilation stream ended without result')),
                err => {
                    const errMsg = `Compilation failed: ${err.message}`;
                    logger.error(errMsg);
                    return new Error(errMsg);
                }
            ).catch(reject);
        });

        if (output?.build_path) {
            logger.info('Compilation successful, sketch path:', tmpSketchPath, ', build path:', output.build_path);
            return tmpSketchPath;
        } else {
            throw new Error('Compilation failed: No binary path received in output');
        }
    }

    /**
     * Uploads the compiled code to the specified Arduino board.
     * The method should be called after {@link compileCode}.
     * This method uses the Arduino CLI to upload the code located at the given build path.
     * The upload progress and results are logged.
     * @param sketchPath - {@link PathLike} The path to the sketch directory containing the compiled code.
     * @param board - The {@link Board} and {@link Port} information for the target Arduino board.
     * @returns A {@link Promise} that resolves when the upload is complete.
     * @override
     */
    async uploadCode(sketchPath: PathLike, board: Board & Port): Promise<void> {
        if (!this.client) throw new Error('Upload service not available');
        return this.streamCall(
            this.client.upload,
            {
                instance: this.instance,
                port: {
                    address: board.address || this.options.serialPort
                },
                sketch_path: sketchPath.toString(),
                fqbn: board.fqbn,
                verbose: true,
                verify: true
            },
            response => {
                if (response.result) {
                    logger.info('Upload result', { updatedUploadPort: response.result.updated_upload_port });
                } else if (response.err_stream) {
                    logger.error('Upload error:', response.err_stream);
                } else if (response.out_stream) {
                    logger.debug('Upload output stream', { output: response.out_stream });
                }
            },
            undefined,
            () => logger.info('Upload completed'),
            err => {
                const errMsg = `Upload failed: ${err.message}`;
                logger.error(errMsg);
                return new Error(errMsg);
            }
        );
    }

    /**
     * Opens a serial connection to the Arduino board.
     * This method sets up a duplex gRPC stream to monitor serial data from the board.
     * Incoming data is passed to the provided callback function.
     * The method also allows configuring the serial port and baud rate.
     * @param onData - The callback function to handle incoming serial data as a string.
     * @param options - Optional {@link SerialOptions} to configure the serial connection.
     * @returns A {@link Promise} that resolves when the serial connection is successfully opened.
     * @override
     */
    async openSerial(onData: SerialDataCallback, options?: SerialOptions): Promise<void> {
        if (!this.client) throw new Error('Serial service not available');
        if (!this.instance) throw new Error('Instance not initialized');
        if (options?.serialPort) this.options.serialPort = options.serialPort;
        if (options?.baudRate) this.options.baudRate = options.baudRate;
        this.serialIsReady = false;
        const req: MonitorRequest = {
            open_request: {
                instance: this.instance,
                port: {
                    address: this.options.serialPort,
                    protocol: 'serial'
                },
                port_configuration: {
                    settings: [
                        {
                            setting_id: 'baudrate',
                            value: this.options.baudRate.toString()
                        }
                    ]
                }
            }
        };
        const duplex = this.client.monitor();
        duplex.on('data', (response: MonitorResponse) => {
            if (response.rx_data) {
                if (typeof response.rx_data === 'string') {
                    onData(response.rx_data);
                } else {
                    const dataStr = new TextDecoder().decode(response.rx_data);
                    onData(dataStr);
                }
            } else if (response.error) {
                logger.error('Serial monitor error received', {
                    error: response.error
                });
                this.emitServiceError('serial-open', new Error(response.error));
            } else if (response.applied_settings) {
                logger.debug('Serial monitor applied settings', { settings: response.applied_settings });
            } else if (response.success !== undefined) {
                logger.debug('Serial monitor success status', { success: response.success });
                this.serialIsReady = response.success;
            }
        });
        duplex.on('error', (err: Error) => {
            logger.error('Serial monitor stream error', {
                error: err.message,
                stack: err.stack
            });
            this.emitServiceError('serial-stream', err);
        });
        duplex.on('end', () => {
            logger.info('Serial monitor stream ended');
        });
        await new Promise<void>(resolve => {
            duplex.write(req, () => {
                logger.info('Serial monitor opened', {
                    serialPort: this.options.serialPort,
                    baudRate: this.options.baudRate
                });
                resolve();
            });
        });
        await new Promise(resolve => {
            const successListener = (response: MonitorResponse) => {
                if (response.success) {
                    duplex.off('data', successListener);
                    resolve(true);
                } else if (response.error) {
                    duplex.off('data', successListener);
                    throw new Error(`Failed to open serial monitor: ${response.error}`);
                }
            };
            duplex.on('data', successListener);
        });
        this.serialConnection = duplex;
    }

    /**
     * Closes the currently open serial connection to the Arduino board.
     * This method sends a close request over the gRPC stream and ends the connection.
     * @returns A {@link Promise} that resolves when the serial connection is successfully closed.
     * @override
     */
    async closeSerial(): Promise<void> {
        if (!this.serialConnection) throw new Error('Serial connection not open');
        this.serialConnection.write({
            close: true
        });
        this.serialConnection.end();
        this.serialConnection = null;
        this.serialIsReady = false;
    }

    /**
     * Cleanup method to stop the Arduino CLI daemon and close any open connections.
     * Should be called when shutting down the application.
     * @returns A {@link Promise} that resolves when cleanup is complete.
     */
    async cleanup(): Promise<void> {
        // Close serial connection if open
        if (this.serialConnection) {
            try {
                await this.closeSerial();
            } catch (err) {
                logger.error('Error closing serial connection during cleanup:', err);
            }
        }

        // Stop the daemon
        if (this.daemonManager.isRunning()) {
            logger.info('Stopping Arduino CLI daemon...');
            await this.daemonManager.stop();
        }
    }

    /**
     * Sends data over the currently open serial connection to the Arduino board.
     * This method should throw an error if no serial connection is open.
     * The data has to have a EOL character. If not the implementation should add a default (`\n`).
     * @param data - The string data to send over the serial connection.
     * @returns A {@link Promise} that resolves when the data has been sent.
     * @override
     */
    async sendSerial(data: string): Promise<void> {
        if (!this.serialConnection) throw new Error('Serial connection not open');
        if (!this.serialIsReady) {
            throw new Error('Serial connection not ready: waiting for initialization to complete before sending data');
        }
        const message = new TextEncoder().encode(data);
        logger.debug('Sending serial data', {
            payload: data,
            encodedLength: message.length
        });
        const req: MonitorRequest = {
            message: 'tx_data',
            tx_data: message
        };
        this.serialConnection.write(req, () => {
            logger.debug('Serial data written to monitor stream', {
                encodedLength: message.length
            });
        });
    }

    /**
     * Checks if the serial connection to the Arduino board is currently open.
     * This method should return true if a serial connection is open and the connection can receive data, false otherwise.
     * @returns A {@link Promise} that resolves to a boolean indicating whether the serial connection is open and can receive data.
     * @override
     */
    isSerialOpen(): boolean {
        return this.serialConnection !== null && this.serialIsReady;
    }

    /**
     * Updates the baud rate for the currently open serial connection.
     * If no connection is open, this method should throw an error.
     * @param baudRate - The new baud rate to set for the serial communication.
     * @returns A {@link Promise} that resolves when the baud rate has been updated.
     * @override
     */
    async updateBaudRate(baudRate: number): Promise<void> {
        if (!this.serialConnection) throw new Error('Serial connection not open');
        this.options.baudRate = baudRate;
        const req: MonitorRequest = {
            updated_configuration: {
                settings: [
                    { setting_id: 'baudrate', value: this.options.baudRate.toString() },
                    { setting_id: 'bits', value: '8' },
                    { setting_id: 'parity', value: 'none' },
                    { setting_id: 'stop_bits', value: '1' },
                    { setting_id: 'dts', value: 'on' },
                    { setting_id: 'rts', value: 'on' }
                ]
            }
        };
        this.serialConnection.write(req);
    }

    /**
     * Lists all installed Arduino libraries using the gRPC client.
     *
     * @returns A promise resolving to an array of installed {@link Library} objects.
     * @override
     */
    async listLibraries(): Promise<Library[]> {
        if (!this.client) throw new Error('Library service not available');
        return new Promise((resolve, reject) => {
            this.unaryCall(
                // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
                this.client!.libraryList,
                { instance: this.instance },
                async response => {
                    if (response?.installed_libraries) {
                        resolve(response.installed_libraries.map(lib => lib.library).filter(Boolean) as Library[]);
                    } else {
                        reject(new Error('Failed to list libraries'));
                    }
                }
            );
        });
    }

    /**
     * Installs an Arduino library by name and optional version using a gRPC stream.
     *
     * @param libraryId - Name of the library to install.
     * @param version - Optional version string.
     * @returns A promise that resolves when installation is complete.
     * @override
     */
    async installLibrary(libraryId: string, version?: string): Promise<void> {
        if (!this.client) throw new Error('Library service not available');
        return this.streamCall(this.client.libraryInstall, { instance: this.instance, name: libraryId, version }, response => {
            if (response.result) {
                logger.info('Library installation result:', response.result);
            } else if (response.task_progress) {
                logger.debug('Library installation progress', {
                    percent: response.task_progress.percent,
                    message: response.task_progress.message
                });
            } else {
                logger.debug('Library installation response', { response });
            }
        });
    }

    /**
     * Uninstalls an Arduino library by name using a gRPC stream.
     *
     * @param libraryId - Name of the library to uninstall.
     * @returns A promise that resolves when uninstallation is complete.
     * @override
     */
    async uninstallLibrary(libraryId: string): Promise<void> {
        if (!this.client) throw new Error('Library service not available');
        return this.streamCall(this.client.libraryUninstall, { instance: this.instance, name: libraryId }, response => {
            if (response.result) {
                logger.info('Library uninstallation result:', response.result);
            } else if (response.task_progress) {
                logger.debug('Library uninstallation progress', {
                    percent: response.task_progress.percent,
                    message: response.task_progress.message
                });
            } else {
                logger.debug('Library uninstallation response', { response });
            }
        });
    }

    /**
     * Checks whether any installed Arduino libraries can be updated.
     *
     * @returns A promise resolving to `true` if upgradable libraries are found, `false` otherwise.
     * @override
     */
    async areLibrariesUpgradable(): Promise<boolean> {
        if (!this.client) throw new Error('Library service not available');
        return this.unaryCall(this.client.libraryList, { instance: this.instance, updatable: true, all: true }, response => {
            if (response?.installed_libraries !== undefined) {
                return true;
            } else {
                return false;
            }
        });
    }

    /**
     * Upgrades all installed Arduino libraries via a gRPC stream.
     *
     * @returns A promise that resolves when library upgrade completes.
     * @override
     */
    async upgradeAllLibraries(): Promise<void> {
        if (!this.client) throw new Error('Library service not available');
        return this.streamCall(this.client.libraryUpgradeAll, { instance: this.instance }, response => {
            if (response.result) {
                logger.info('Library upgrade result:', response.result);
            } else if (response.task_progress) {
                logger.debug('Library upgrade progress', {
                    percent: response.task_progress.percent,
                    message: response.task_progress.message
                });
            } else {
                logger.debug('Library upgrade response', { response });
            }
        });
    }

    /**
     * Searches and lists Arduino core platforms available from index.
     *
     * @returns A promise resolving to an array of {@link Platform} search results.
     * @override
     */
    async listPlatforms(): Promise<Platform[]> {
        if (!this.client) throw new Error('Platform service not available');
        return new Promise((resolve, reject) => {
            this.unaryCall(
                // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
                this.client!.platformSearch,
                { instance: this.instance },
                async response => {
                    if (response?.search_output) {
                        resolve(response.search_output);
                    } else {
                        reject(new Error('Failed to list platforms'));
                    }
                }
            );
        });
    }

    /**
     * Uninstalls an Arduino core platform by platform ID.
     *
     * @param platformId - The identifier of the platform (e.g., 'arduino:avr').
     * @returns A promise that resolves when platform uninstallation completes.
     * @override
     */
    async uninstallPlatform(platformId: string): Promise<void> {
        if (!this.client) throw new Error('Platform service not available');
        return this.streamCall(this.client.platformUninstall, { instance: this.instance, platform_id: platformId }, response => {
            if (response.result) {
                logger.info('Platform uninstallation result:', response.result);
            } else if (response.task_progress) {
                logger.debug('Platform uninstallation progress', {
                    percent: response.task_progress.percent,
                    message: response.task_progress.message
                });
            } else {
                logger.debug('Platform uninstallation response', { response });
            }
        });
    }

    /**
     * Checks whether any installed Arduino core platforms have newer versions available.
     *
     * @returns A promise resolving to `true` if upgradable platforms exist, `false` otherwise.
     * @override
     */
    async arePlatformsUpgradable(): Promise<boolean> {
        if (!this.client) throw new Error('Platform service not available');
        const result = await this.unaryCall(this.client.platformSearch, { instance: this.instance }, response => {
            if (response?.search_output) {
                return response.search_output.some(platform => platform.installed_version != platform.latest_version && platform.latest_version !== '');
            } else {
                return false;
            }
        });
        return result;
    }

    /**
     * Upgrades all installed Arduino core platforms via a gRPC stream.
     *
     * @returns A promise that resolves when platform upgrade completes.
     * @override
     */
    async upgradeAllPlatforms(): Promise<void> {
        if (!this.client) throw new Error('Platform service not available');
        return this.streamCall(this.client.platformUpgrade, { instance: this.instance }, response => {
            if (response.result) {
                logger.info('Platform upgraded:', response.result.platform);
            } else if (response.task_progress) {
                logger.debug('Platform upgrade progress', {
                    percent: response.task_progress.percent,
                    message: response.task_progress.message
                });
            } else {
                logger.debug('Platform upgrade response', { response });
            }
        });
    }
}

/**
 * A callback type for unary gRPC methods.
 * @typeParam ResponseType - The type of the response data as specified in the proto definition for the {@link grpc.ClientUnaryCall}.
 * @param error - The {@link grpc.ServiceError} if an error occurred, or null if the call was successful.
 * @param response - The response data of type {@link ResponseType} returned from the gRPC call.
 */
type UnaryCallback<ResponseType> = (error: grpc.ServiceError | null, response: ResponseType) => void;

/**
 * A type representing a unary gRPC method ({@link grpc.ClientUnaryCall}).
 * @typeParam RequestType - The type of the request data as specified in the proto definition for the {@link grpc.ClientUnaryCall}.
 * @typeParam ResponseType - The type of the response data as specified in the proto definition for the {@link grpc.ClientUnaryCall}.
 * @param request - The request data of type {@link RequestType} to send with the gRPC call.
 * @param callback - The {@link UnaryCallback} to handle the response or error from the gRPC call.
 */
type UnaryMethod<RequestType, ResponseType> = (request: RequestType, callback: UnaryCallback<ResponseType>) => void;

/**
 * A type representing a streaming gRPC method ({@link grpc.ClientReadableStream}).
 * @typeParam RequestType - The type of the request data as specified in the proto definition for the {@link grpc.ClientReadableStream}.
 * @typeParam ResponseType - The type of the response data as specified in the proto definition for the {@link grpc.ClientReadableStream}.
 * @param request - The request data of type {@link RequestType} to send with the gRPC call.
 * @param metadata - The {@link grpc.Metadata} to send with the gRPC call.
 * @returns - A {@link grpc.ClientReadableStream} that delivers responses of type {@link ResponseType}.
 */
type StreamMethod<RequestType, ResponseType> = (request: RequestType, metadata: grpc.Metadata) => grpc.ClientReadableStream<ResponseType>;

/**
 * Options specific to the CLI gRPC client.
 * These options include the address of the gRPC server and the directory containing the proto files.
 */
interface CliOptions {
    address?: string;
    protoDir?: string;
}

export default CliArduinoGrpcClient;
export type { CliOptions };
