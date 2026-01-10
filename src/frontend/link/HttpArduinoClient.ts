import { ArduinoServiceClient } from './ArduinoServiceClient';
import { Board, Port } from '.';
import { SerialOptions, BoardInfo } from '@/shared/types/ArduinoService';

interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: string;
}

interface BackendEvent {
    type: 'serial-data';
    data: string;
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
            
            this.ws.onmessage = (event) => {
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
            
            this.ws.onerror = (error) => {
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
    
    private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
        const response = await fetch(`${this.baseUrl}${endpoint}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options?.headers,
            },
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
                baudRate: options?.baudRate,
            }),
        });
    }

    async isReady(): Promise<boolean> {
        return await this.request<boolean>('/api/ready');
    }
    
    async getVersion(): Promise<string> {
        return await this.request<string>('/api/version');
    }
    
    async listBoards(): Promise<BoardInfo[]> {
        return await this.request<BoardInfo[]>('/api/boards');
    }
    
    async installPlatform(platform_id: string): Promise<void> {
        return await this.request('/api/install-platform', {
            method: 'POST',
            body: JSON.stringify({ platform_id }),
        });
    }
    
    async listInstalledDevices(): Promise<Board[]> {
        return await this.request<Board[]>('/api/installed-devices');
    }

    async compileCode(code: string, board: Board): Promise<string> {
        return await this.request<string>('/api/compile', {
            method: 'POST',
            body: JSON.stringify({ code, board }),
        });
    }
    
    async uploadCode(buildPath: string, board: Board & Port): Promise<void> {
        await this.request('/api/upload', {
            method: 'POST',
            body: JSON.stringify({
                buildPath,
                board,
            }),
        });
    }
    
    async openSerial(onData: (data: string) => void, options?: SerialOptions): Promise<void> {
        this.serialDataCallback = onData;

        await this.request('/api/serial/open', {
            method: 'POST',
            body: JSON.stringify({
                serialPort: options?.serialPort,
                baudRate: options?.baudRate,
            }),
        });
    }
    
    async closeSerial(): Promise<void> {
        await this.request('/api/serial/close', {
            method: 'POST',
        });

        this.serialDataCallback = null;
    }

    async sendSerial(data: string): Promise<void> {
        await this.request('/api/serial/send', {
            method: 'POST',
            body: JSON.stringify({ data }),
        });
    }

    async isSerialOpen(): Promise<boolean> {
        return await this.request<boolean>('/api/serial/status');
    }

    async updateBaudRate(baudRate: number): Promise<void> {
        await this.request('/api/serial/baudrate', {
            method: 'POST',
            body: JSON.stringify({ baudRate }),
        });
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
