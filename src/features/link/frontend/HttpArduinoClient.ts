import { ArduinoServiceClient } from './ArduinoServiceClient';
import { Board, Port } from '.';
import { SerialOptions, BoardInfo } from '@/contracts/types/ArduinoService';
import { ApiResponse } from '@/contracts/types/electron';
import DeviceRegistry from '@/features/devices/frontend/common/DeviceRegistry';
import { Device, DeviceData } from '@/contracts/types/Devices';
import { toBackendRequestError } from './errors';

interface BackendEvent {
    type: 'serial-data';
    data: string;
}

enum VendorIDs {
    Arduino = '9025',
    WCH = '6790'
}

/**
 * HTTP/WebSocket client for web deployments.
 * Communicates with the backend server via REST API and WebSocket.
 */
export class HttpArduinoClient extends ArduinoServiceClient {
    private ws: WebSocket | null = null;
    private serialDataCallback: ((data: string) => void) | null = null;
    private reconnectInterval: number | null = null;
    private serialAbortController: AbortController | null = null;
    private serialPort: SerialPort | undefined = undefined;

    /**
     * Initializes the HTTP Arduino client.
     * Sets up the WebSocket connection and fetches the list of devices from the backend.
     * @param baseUrl - The base url for the backend API (default: 'http://localhost:3001')
     * @param wsUrl - The WebSocket url for receiving real-time events from the backend (default: 'ws://localhost:3001')
     */
    constructor(
        private baseUrl: string = 'http://localhost:3001',
        private wsUrl: string = 'ws://localhost:3001'
    ) {
        super();
        this.connectWebSocket();
        this.fetchDevices();
    }

    /**
     * Establishes a WebSocket connection to the backend server to receive real-time events such as serial data.
     * Handles reconnection logic in case the connection is lost.
     * The WebSocket listens for messages from the backend, parses them as JSON, and emits events based on the message type.
     * Currently, it handles 'serial-data' events and calls the registered serial data callback if available.
     * If the connection is lost, it attempts to reconnect every 5 seconds until successful.
     * @privateRemarks
     *
     * The WebSocket connection is used to receive real-time events from the backend, which is necessary for features like live serial data updates.
     * The REST API is used for request-response interactions such as fetching device lists, compiling code, etc.
     * This separation allows for efficient real-time communication while still supporting traditional API calls.
     *
     * @internal
     */
    private connectWebSocket() {
        try {
            this.ws = new WebSocket(this.wsUrl);

            this.ws.onopen = () => {
                console.log('WebSocket connected');
                if (this.reconnectInterval) {
                    clearInterval(this.reconnectInterval);
                    this.reconnectInterval = null;
                }
            };

            this.ws.onmessage = event => {
                try {
                    const backendEvent: BackendEvent = JSON.parse(event.data);
                    if (backendEvent.type === 'serial-data') {
                        if (this.serialDataCallback) {
                            this.serialDataCallback(backendEvent.data);
                        }
                        this.emit('serial-data', backendEvent.data);
                    }
                } catch (error) {
                    console.error('Failed to parse WebSocket message:', error);
                }
            };

            this.ws.onerror = error => {
                console.error('WebSocket error:', error);
            };

            this.ws.onclose = () => {
                console.log('WebSocket disconnected');
                // Attempt to reconnect
                if (!this.reconnectInterval) {
                    this.reconnectInterval = window.setInterval(() => {
                        console.log('Attempting to reconnect WebSocket...');
                        this.connectWebSocket();
                    }, 5000);
                }
            };
        } catch (error) {
            console.error('Failed to create WebSocket connection:', error);
        }
    }

    /**
     * Fetches the list of available devices from the backend server and loads them into the DeviceRegistry.
     * This method first retrieves the list of device FQBNs from the backend, then makes individual requests for each device's details, and finally constructs Device instances and loads them into the registry.
     * @returns A {@link Promise} that resolves when the devices have been fetched and loaded, or rejects if there was an error during the process.
     * @internal
     */
    private async fetchDevices(): Promise<void> {
        try {
            const deviceFQBNs = await this.request<string[]>('/api/devices');
            const rawDevices: DeviceData[] = await Promise.all(deviceFQBNs.map(fqbn => this.request<DeviceData>(`/api/device/${fqbn}`)));
            const devices: Device[] = rawDevices.map(Device.fromJson);
            DeviceRegistry.getInstance().loadDevices(devices);
        } catch (error) {
            console.error('Failed to fetch devices:', error);
        }
    }

    /**
     * Requests permission from the user to access USB devices using the WebUSB API.
     * This method prompts the user to select a USB device that matches the specified vendor IDs (Arduino and WCH in this case).
     * If the user grants permission, the selected device is logged to the console. If the user denies permission or an error occurs, an error message is logged.
     * @returns A {@link Promise} that resolves when the permission request is complete, regardless of whether permission was granted or denied.
     * @internal
     */
    private async requestUsbPermission() {
        const usb = navigator.usb;
        if (!usb) {
            console.error('WebUSB API is not supported in this browser');
            return;
        }
        await usb
            .requestDevice({ filters: Object.values(VendorIDs).map(vendorId => ({ vendorId: Number(vendorId) })) })
            .then(device => {
                console.log('USB Device selected:', device);
            })
            .catch(error => {
                console.error('USB permission denied:', error);
            });
    }

    /**
     * Finds a serial port that matches the currently selected device in the DeviceRegistry by comparing the vendor and product IDs of the connected serial ports with those of the selected device.
     * @returns A {@link Promise} that resolves with the matching serial port or undefined if no match is found.
     */
    private async findMatchingPort(): Promise<SerialPort | undefined> {
        if (!navigator.serial) {
            console.error('WebSerial API is not supported in this browser');
            return;
        }
        const ports = await navigator.serial.getPorts();
        const device = DeviceRegistry.getInstance().getCurrentDevice();
        return ports.find(port => {
            const info = port.getInfo();
            console.log('Checking port with info:', info);
            return device?.getVendors().some(vendor => Number(vendor.vendorId) === info.usbVendorId && Number(vendor.productId) === info.usbProductId) ?? false;
        });
    }

    /**
     * Makes a request to the backend API with the specified endpoint and options, and returns the response data.
     * This method is a helper function that abstracts the details of making HTTP requests to the backend API.
     * It constructs the full URL using the baseUrl and endpoint, sets the appropriate headers, and handles the response by checking the success status and returning the data or throwing an error if the request failed.
     * @param endpoint - The API endpoint to call (e.g., '/api/init', '/api/ready', etc.)
     * @param options - Optional fetch options such as method, headers, body, etc.
     * @returns A {@link Promise} that resolves with the response data or rejects with an error.
     * @internal
     */
    private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
        const response = await fetch(`${this.baseUrl}${endpoint}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options?.headers
            }
        });

        const data: ApiResponse<T> = await response.json();
        this.lastRequestId = data.requestId ?? this.lastRequestId;

        if (!data.success) {
            throw toBackendRequestError('Request failed', data.requestId, data.operation, data.error);
        }

        return data.data as T;
    }

    /**
     * Initializes the Arduino service by sending a request to the backend API.
     * This method can also accept optional {@link SerialOptions|serial options} such as the {@link SerialOptions#serialPort|serial port} and {@link SerialOptions#baudRate|baud rate}, which are sent to the backend to configure the serial connection.
     * The backend will handle the initialization logic, and this method will throw an error if the initialization fails for any reason.
     * @param options - Optional {@link SerialOptions|serial configuration options} including the {@link SerialOptions#serialPort|serial port} and {@link SerialOptions#baudRate|baud rate}.
     * @returns A {@link Promise} that resolves when the initialization is successful or rejects with an error if it fails.
     * @override
     */
    async init(options?: SerialOptions): Promise<void> {
        await this.request('/api/init', {
            method: 'POST',
            body: JSON.stringify({
                serialPort: options?.serialPort,
                baudRate: options?.baudRate
            })
        });
    }

    /**
     * Checks if the Arduino service is ready by sending a request to the backend API.
     * This method will return a boolean indicating whether the service is ready to accept requests.
     * If the request fails for any reason, it will throw an error with the appropriate message.
     * @returns A {@link Promise} that resolves with a boolean indicating whether the Arduino service is ready, or rejects with an error if the request fails.
     * @override
     */
    async isReady(): Promise<boolean> {
        return await this.request<boolean>('/api/ready');
    }

    /**
     * Retrieves the version of the Arduino CLI being used by sending a request to the backend API.
     * This method will return a string representing the version of the Arduino CLI.
     * If the request fails for any reason, it will throw an error with the appropriate message.
     * @returns A {@link Promise} that resolves with the version string of the Arduino CLI, or rejects with an error if the request fails.
     * @override
     */
    async getVersion(): Promise<string> {
        return await this.request<string>('/api/version');
    }

    /**
     * Fetches the list of connected boards from the backend API.
     * This method first requests permission to access USB devices, then retrieves the list of connected USB devices using the WebUSB API.
     * It constructs a list of {@link BoardInfo} objects based on the connected devices and the device registry, filtering out any devices that do not match known FQBNs in the registry.
     * The resulting list of boards is returned as a promise. If any step in the process fails, an error will be thrown with the appropriate message.
     * @returns A {@link Promise} that resolves with an array of {@link BoardInfo} objects representing the connected boards, or rejects with an error if the process fails.
     * @override
     */
    async listBoards(): Promise<BoardInfo[]> {
        await this.requestUsbPermission();
        const usb = navigator.usb;
        if (!usb) {
            console.error('WebUSB API is not supported in this browser');
            return [];
        }
        // Get the list of connected boards from the WebSerial API or the WebUSB API and return it in the expected format
        const devices = await usb.getDevices();
        const deviceRegistry = DeviceRegistry.getInstance();
        console.log('Connected USB devices:', devices);
        if (devices.length === 0) {
            console.warn('No USB devices found');
        }
        const boards: BoardInfo[] = devices
            .map(device => {
                const board: BoardInfo = {
                    hardware_id: String(device.productId),
                    matching: [
                        {
                            name: device.productName || 'Unknown Device',
                            fqbn: deviceRegistry.getFQBNForDevice({ vendorId: device.vendorId.toString(), productId: device.productId.toString() }) || 'unknown:unknown:unknown'
                        }
                    ],
                    port: 'USB', // TODO: This is a placeholder, as USB devices don't have traditional serial ports. You may want to implement a more specific logic to determine the port or connection method.
                    protocol: 'usb',
                    properties: {
                        manufacturer: device.manufacturerName || device.vendorId.toString(),
                        serialNumber: device.serialNumber || 'Unknown Serial Number'
                    }
                };
                return board;
            })
            .filter(board => board.matching.some(match => deviceRegistry.hasDevice(match.fqbn)));
        return Promise.resolve(boards);
    }

    /**
     * Installs the specified platform by sending a request to the backend API.
     * This method takes a platform ID as an argument and sends it to the backend to trigger the installation process for that platform.
     * The backend will handle the installation logic, and this method will throw an error if the installation fails for any reason.
     * @param platform_id - The ID of the platform to install.
     * @returns A {@link Promise} that resolves when the platform installation is complete, or rejects with an error if the request fails.
     * @override
     */
    async installPlatform(platform_id: string): Promise<void> {
        return await this.request('/api/install-platform', {
            method: 'POST',
            body: JSON.stringify({ platform_id })
        });
    }

    /**
     * Fetches the list of installed devices from the backend API.
     * This method sends a request to the backend to retrieve the list of devices that are currently installed and available for use.
     * The backend will return an array of {@link Board} objects representing the installed devices, which is then filtered to include only those that have a known FQBN in the DeviceRegistry.
     * The resulting list of installed devices is returned as a promise. If the request fails for any reason, an error will be thrown with the appropriate message.
     * @returns A {@link Promise} that resolves with an array of {@link Board} objects representing the installed devices, or rejects with an error if the request fails.
     * @override
     */
    async listInstalledDevices(): Promise<Board[]> {
        return await this.request<Board[]>('/api/installed-devices').then(boards => {
            return boards.filter(board => !board.fqbn || DeviceRegistry.getInstance().hasDevice(board.fqbn));
        });
    }

    /**
     * Compiles the given code for the specified {@link Board} by sending a request to the backend API.
     * This method takes the source code and the {@link Board|target board} as arguments, sends them to the backend for compilation, and returns the path to the compiled binary or any relevant output from the compilation process.
     * The backend will handle the compilation logic, and this method will throw an error if the compilation fails for any reason.
     * @param code - The source code to compile.
     * @param board - The {@link Board|target board} for which to compile the code, including its FQBN and other relevant information.
     * @returns A {@link Promise} that resolves with the path to the compiled binary or any relevant output from the compilation process, or rejects with an error if the request fails.
     * @override
     */
    async compileCode(code: string, board: Board): Promise<string> {
        return await this.request<string>('/api/compile', {
            method: 'POST',
            body: JSON.stringify({ code, board })
        });
    }

    /**
     * Uploads the compiled code to the specified {@link Board}.
     * This method takes the path to the compiled binary and the {@link Board|target board} as arguments, gets the compiled code from the backend for uploading, and returns a promise that resolves when the upload is complete.
     * The upload process may involve using the WebUSB API or WebBluetooth API to transfer the compiled code to the board, depending on the connection method supported by the board.
     * The code has to be compiled first using the {@link compileCode} method!
     * @param buildPath - The path to the compiled binary.
     * @param board - The {@link Board|target board} to which to upload the code, including its FQBN and port information.
     * @returns A {@link Promise} that resolves when the upload is complete, or rejects with an error if the upload fails.
     * @override
     */
    async uploadCode(buildPath: string, board: Board & Port): Promise<void> {
        // TODO: Get the compiled binary from the server and then upload it via WebUSB API or WebBluetooth API to the board
        const deviceRegistry = DeviceRegistry.getInstance();
        if (board.fqbn && deviceRegistry.getCurrentDevice()?.getFQBN() !== board.fqbn) {
            deviceRegistry.setCurrentDevice(board.fqbn);
        }
        const usb = navigator.usb;
        if (!usb) {
            console.error('WebUSB API is not supported in this browser');
            return;
        }
        const usbDevice = await usb.getDevices().then(devices =>
            devices.find(device =>
                deviceRegistry
                    .getCurrentDevice()
                    ?.getVendors()
                    .some(vendor => vendor.vendorId === device.vendorId.toString() && vendor.productId === device.productId.toString())
            )
        );
        const code = await this.request<string>('/api/get-compiled-code', {
            method: 'POST',
            body: JSON.stringify({ buildPath })
        });
        if (!usbDevice) {
            console.error('No matching USB device found for upload');
        }
        if (!code) {
            console.error('No compiled code received from server');
        }
        console.warn('Upload functionality is not fully implemented yet.');
    }

    /**
     * Opens a serial connection to the board and sets up a callback to handle incoming serial data.
     * @param onData - A callback function that will be called whenever new serial data is received from the board. The data will be passed as a string argument to the callback.
     * @param options - Optional {@link SerialOptions|serial configuration options} that may include the {@link SerialOptions.serialPort|serial port} to connect to and the {@link SerialOptions.baudRate|baud rate} for the connection. These options will be used to configure the serial connection when it is opened.
     * @returns A {@link Promise} that resolves when the serial connection has been successfully opened, or rejects with an error if the connection fails to open.
     * @override
     */
    async openSerial(onData: (data: string) => void, options?: SerialOptions): Promise<void> {
        this.serialDataCallback = onData;
        if (!navigator.serial) {
            console.error('WebSerial API is not supported in this browser');
            return;
        }
        const device = DeviceRegistry.getInstance().getCurrentDevice();
        let selectedPort: SerialPort | undefined;
        await navigator.serial
            .requestPort({ filters: device?.getVendors().map(vendor => ({ usbVendorId: Number(vendor.vendorId), usbProductId: Number(vendor.productId) })) || [] })
            .then(port => {
                console.log('Serial port selected:', port);
                selectedPort = port;
            })
            .catch(error => {
                console.error('Serial port selection failed:', error);
            });
        this.serialPort = selectedPort || (await this.findMatchingPort());
        if (!this.serialPort) {
            console.error('No matching serial port found');
            return;
        }
        await this.serialPort.open({ baudRate: options?.baudRate || 9600 });
        this.serialAbortController = new AbortController();
        const signal = this.serialAbortController.signal;
        this.readSerialLoop(signal).catch(error => {
            if (error.name !== 'AbortError') {
                console.error('Error in serial read loop:', error);
            }
        });
    }

    private async readSerialLoop(signal: AbortSignal): Promise<void> {
        const reader = this.serialPort?.readable?.getReader();
        if (!reader) return;
        const textDecoder = new TextDecoder();
        try {
            while (!signal.aborted) {
                const { value, done } = await reader.read();
                if (done || signal.aborted) break;
                if (value && this.serialDataCallback) {
                    const data = textDecoder.decode(value);
                    this.serialDataCallback(data);
                }
            }
        } finally {
            reader.releaseLock();
        }
    }

    /**
     * Closes the serial connection to the board.
     * @returns A {@link Promise} that resolves when the serial connection has been closed, or rejects with an error if the close operation fails.
     * @override
     */
    async closeSerial(): Promise<void> {
        if (this.serialAbortController) {
            this.serialAbortController.abort();
            this.serialAbortController = null;
        }
        if (!this.serialPort) {
            console.warn('No serial port found to close');
            return;
        }
        await this.serialPort.close();

        this.serialDataCallback = null;
    }

    /**
     * Sends data to the board via the serial connection.
     * @param data - The string data to send to the board over the serial connection. This data will be encoded and transmitted to the board using the WebSerial API.
     * @returns A {@link Promise} that resolves when the data has been sent, or rejects with an error if the send operation fails.
     * @override
     */
    async sendSerial(data: string): Promise<void> {
        if (!this.serialPort) {
            console.error('No serial port found to send data');
            return;
        }
        const writer = this.serialPort.writable?.getWriter();
        if (!writer) {
            console.error('Failed to get writer for serial port');
            return;
        }
        const encodedData = new TextEncoder().encode(data);
        try {
            await writer.write(encodedData);
        } finally {
            writer.releaseLock();
        }
    }

    /**
     * Checks if the serial connection to the board is currently open.
     * @returns A {@link Promise} that resolves with a boolean indicating whether the serial connection is open, or rejects with an error if the check fails.
     * @override
     */
    async isSerialOpen(): Promise<boolean> {
        return this.serialPort ? this.serialPort.readable !== null && this.serialPort.writable !== null : false;
    }

    /**
     * Updates the baud rate of the serial connection to the board.
     * @param baudRate - The new baud rate to set for the serial connection. This value will be sent to the backend to update the configuration of the serial connection. Note that changing the baud rate may require reopening the serial connection for the changes to take effect.
     * @returns A {@link Promise} that resolves when the baud rate has been updated, or rejects with an error if the update fails.
     * @override
     */
    async updateBaudRate(baudRate: number): Promise<void> {
        if (!this.serialPort) {
            console.error('No serial port found to update baud rate');
            return;
        }
        if (!this.serialDataCallback) {
            console.error('No serial data callback found to maintain during baud rate update');
            return;
        }
        const callback = this.serialDataCallback;
        if (this.serialPort.readable || this.serialPort.writable) {
            await this.closeSerial();
        }
        await this.openSerial(callback, { baudRate });
    }

    /**
     * Cleans up resources used by the client, such as closing the WebSocket connection and clearing any intervals or callbacks.
     * This method should be called when the client is no longer needed to ensure that all resources are properly released and there are no memory leaks or dangling connections.
     */
    cleanup() {
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
        if (this.reconnectInterval) {
            clearInterval(this.reconnectInterval);
            this.reconnectInterval = null;
        }
        this.serialDataCallback = null;
    }
}
