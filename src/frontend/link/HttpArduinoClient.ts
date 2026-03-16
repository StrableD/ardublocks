import { ArduinoServiceClient } from './ArduinoServiceClient';
import { Board, Port } from '.';
import { SerialOptions, BoardInfo } from '@/shared/types/ArduinoService';
import DeviceRegistry from '../devices/common/DeviceRegistry';
import { Device, DeviceData } from '@/shared/types/Devices';

interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: string;
}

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

    constructor(
        private baseUrl: string = 'http://localhost:3001',
        private wsUrl: string = 'ws://localhost:3001'
    ) {
        super();
        this.connectWebSocket();
        this.fetchDevices();
    }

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

    private async fetchDevices(): Promise<void> {
        try {
            const deviceFQBNs = await this.request<string[]>('/api/devices');
            const rawDevices: DeviceData[] = await Promise.all(deviceFQBNs.map(fqbn => this.request<DeviceData>(`/api/device/${fqbn}`)));
            const devices: Device[] = rawDevices.map(Device.fromJson);
            DeviceRegistry.loadDevices(devices);
        } catch (error) {
            console.error('Failed to fetch devices:', error);
        }
    }

    private async requestUsbPermission() {
        await navigator.usb
            .requestDevice({ filters: Object.values(VendorIDs).map(vendorId => ({ vendorId: Number(vendorId) })) })
            .then(device => {
                console.log('USB Device selected:', device);
            })
            .catch(error => {
                console.error('USB permission denied:', error);
            });
    }

    private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
        const response = await fetch(`${this.baseUrl}${endpoint}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options?.headers
            }
        });

        const data: ApiResponse<T> = await response.json();

        if (!data.success) {
            throw new Error(data.error || 'Request failed');
        }

        return data.data as T;
    }

    async init(options?: SerialOptions): Promise<void> {
        await this.request('/api/init', {
            method: 'POST',
            body: JSON.stringify({
                serialPort: options?.serialPort,
                baudRate: options?.baudRate
            })
        });
    }

    async isReady(): Promise<boolean> {
        return await this.request<boolean>('/api/ready');
    }

    async getVersion(): Promise<string> {
        return await this.request<string>('/api/version');
    }

    async listBoards(): Promise<BoardInfo[]> {
        await this.requestUsbPermission();
        // Get the list of connected boards from the WebSerial API or the WebUSB API and return it in the expected format
        const devices = await navigator.usb.getDevices();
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
                            fqbn: DeviceRegistry.getFQBNForDevice({ vendorId: device.vendorId.toString(), productId: device.productId.toString() }) || 'unknown:unknown:unknown'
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
            .filter(board => board.matching.some(match => DeviceRegistry.hasDevice(match.fqbn)));
        return Promise.resolve(boards);
    }

    async installPlatform(platform_id: string): Promise<void> {
        return await this.request('/api/install-platform', {
            method: 'POST',
            body: JSON.stringify({ platform_id })
        });
    }

    async listInstalledDevices(): Promise<Board[]> {
        return await this.request<Board[]>('/api/installed-devices').then(boards => {
            return boards.filter(board => !board.fqbn || DeviceRegistry.hasDevice(board.fqbn));
        });
    }

    async compileCode(code: string, board: Board): Promise<string> {
        return await this.request<string>('/api/compile', {
            method: 'POST',
            body: JSON.stringify({ code, board })
        });
    }

    async uploadCode(buildPath: string, board: Board & Port): Promise<void> {
        // Get the compiled binary from the server and then upload it via WebUSB API or WebBluetooth API to the board
        if (board.fqbn && DeviceRegistry.getCurrentDevice()?.getFQBN() !== board.fqbn) {
            DeviceRegistry.setCurrentDevice(board.fqbn);
        }
        const usbDevice = await navigator.usb.getDevices().then(devices =>
            devices.find(device =>
                DeviceRegistry.getCurrentDevice()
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

    async openSerial(onData: (data: string) => void, _options?: SerialOptions): Promise<void> {
        this.serialDataCallback = onData;

        // Open a serial connection to the board via the WebSerial API
    }

    async closeSerial(): Promise<void> {
        // Close the serial connection

        this.serialDataCallback = null;
    }

    async sendSerial(_data: string): Promise<void> {
        // Send the given data to the board via the WebSerial API
    }

    async isSerialOpen(): Promise<boolean> {
        // Check if the serial connection is open
        return Promise.resolve(false);
    }

    async updateBaudRate(_baudRate: number): Promise<void> {
        // Update the baud rate of the serial connection
    }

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
