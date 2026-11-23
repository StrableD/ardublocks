import type { MockWailsIPCBridge } from './ipc-bridge';

export interface VirtualPort {
    address: string;
    protocol: string;
    hardwareId?: string;
    properties?: Record<string, string>;
    connectedBoard?: {
        name: string;
        fqbn: string;
    };
    isLocked?: boolean;
}

export interface VirtualLibrary {
    name: string;
    version: string;
    latestVersion?: string;
    author?: string;
    sentence?: string;
    installed: boolean;
    headerFile?: string;
}

export interface VirtualPlatform {
    id: string;
    installedVersion?: string;
    latestVersion?: string;
    name: string;
    installed: boolean;
}

export interface BoardListItem {
    port: string;
    hardware_id: string;
    protocol: string;
    properties: Record<string, string>;
    matching: Array<{ name: string; fqbn: string }>;
}

export interface InstalledDeviceItem {
    name: string;
    fqbn: string;
}

export interface PlatformListItem {
    id: string;
    installedVersion: string;
    latestVersion: string;
    name: string;
    installed: boolean;
}

export interface LibraryListItem {
    name: string;
    version: string;
    author: string;
    sentence: string;
}

export interface VirtualBoardDef {
    name: string;
    fqbn: string;
    platformId: string;
}

/**
 * Virtual in-memory Arduino CLI backend service simulation.
 */
export class VirtualArduinoCLI {
    private initialized: boolean = false;
    private version: string = '0.35.3';
    private ports: Map<string, VirtualPort> = new Map();
    private installedBoards: VirtualBoardDef[] = [];
    private platforms: Map<string, VirtualPlatform> = new Map();
    private libraries: Map<string, VirtualLibrary> = new Map();
    private activeSerialPort: string | null = null;
    private activeSerialBaudRate: number = 9600;
    private serialRxBuffer: string[] = [];
    private serialTxHistory: string[] = [];
    private compileCount: number = 0;
    private uploadCount: number = 0;
    private lastBuildDir: string | null = null;
    private allowPortSharingDuringUpload: boolean = false;

    // Simulation hooks & fault injection
    public compileSyntaxErrorTrigger: string | RegExp | null = null;
    public uploadTimeoutTrigger: string | null = null;
    public uploadFailureTrigger: string | null = null;
    public portBusyTrigger: string | null = null;
    public serialStreamErrorHandler: ((err: Error) => void) | null = null;

    constructor(private bridge: MockWailsIPCBridge) {
        this.populateDefaults();
        this.registerIpcBindings();
    }

    private populateDefaults(): void {
        // Default platforms
        this.platforms.set('arduino:avr', {
            id: 'arduino:avr',
            installedVersion: '1.8.6',
            latestVersion: '1.8.6',
            name: 'Arduino AVR Boards',
            installed: true
        });
        this.platforms.set('esp32:esp32', {
            id: 'esp32:esp32',
            installedVersion: '2.0.14',
            latestVersion: '2.0.14',
            name: 'ESP32 by Espressif Systems',
            installed: true
        });
        this.platforms.set('arduino:samd', {
            id: 'arduino:samd',
            installedVersion: '1.8.13',
            latestVersion: '1.8.13',
            name: 'Arduino SAMD Boards (32-bits ARM Cortex-M0+)',
            installed: false
        });

        // Default boards
        this.installedBoards = [
            { name: 'Arduino Uno', fqbn: 'arduino:avr:uno', platformId: 'arduino:avr' },
            { name: 'Arduino Nano', fqbn: 'arduino:avr:nano', platformId: 'arduino:avr' },
            { name: 'Arduino Mega or Mega 2560', fqbn: 'arduino:avr:mega', platformId: 'arduino:avr' },
            { name: 'ESP32 Dev Module', fqbn: 'esp32:esp32:esp32', platformId: 'esp32:esp32' }
        ];

        // Default connected ports
        this.ports.set('/dev/ttyACM0', {
            address: '/dev/ttyACM0',
            protocol: 'serial',
            hardwareId: 'USB\\VID_2341&PID_0043',
            properties: { pid: '0x0043', vid: '0x2341', serialNumber: '8573531303135111B0C1' },
            connectedBoard: { name: 'Arduino Uno', fqbn: 'arduino:avr:uno' }
        });

        this.ports.set('COM3', {
            address: 'COM3',
            protocol: 'serial',
            hardwareId: 'USB\\VID_10C4&PID_EA60',
            properties: { pid: '0xEA60', vid: '0x10C4' },
            connectedBoard: { name: 'ESP32 Dev Module', fqbn: 'esp32:esp32:esp32' }
        });

        // Default libraries
        this.libraries.set('Servo', {
            name: 'Servo',
            version: '1.2.1',
            author: 'Michael Margolis, Arduino',
            sentence: 'Allows Arduino boards to control a variety of servo motors.',
            installed: true,
            headerFile: 'Servo.h'
        });

        this.libraries.set('LiquidCrystal', {
            name: 'LiquidCrystal',
            version: '1.0.7',
            author: 'Arduino, Adafruit',
            sentence: 'Allows communication with alphanumeric liquid crystal displays (LCDs).',
            installed: true,
            headerFile: 'LiquidCrystal.h'
        });

        this.libraries.set('DHT_sensor_library', {
            name: 'DHT_sensor_library',
            version: '1.4.4',
            author: 'Adafruit',
            sentence: 'Arduino library for DHT11, DHT22, etc Temp & Humidity Sensors',
            installed: false,
            headerFile: 'DHT.h'
        });
    }

    private registerIpcBindings(): void {
        // ArduinoService numeric method IDs:
        this.bridge.registerMethod(830402165, () => this.init()); // Init
        this.bridge.registerMethod(1463477591, () => this.getVersion()); // GetVersion
        this.bridge.registerMethod(1863189134, () => this.listBoards()); // ListBoards
        this.bridge.registerMethod(1854918974, () => this.listInstalledDevices()); // ListInstalledDevices
        this.bridge.registerMethod(2727706013, (code, board) => this.compileCode(code, board)); // CompileCode
        this.bridge.registerMethod(2333595043, (sketchPath, board, port) => this.uploadCode(sketchPath, board, port)); // UploadCode
        this.bridge.registerMethod(437623035, (port, baudRate) => this.openSerial(port, baudRate)); // OpenSerial
        this.bridge.registerMethod(1850394597, () => this.closeSerial()); // CloseSerial
        this.bridge.registerMethod(1858690209, data => this.sendSerial(data)); // SendSerial
        this.bridge.registerMethod(4271055711, () => this.isSerialOpen()); // IsSerialOpen
        this.bridge.registerMethod(1904808152, baudRate => this.updateBaudRate(baudRate)); // UpdateBaudRate
        this.bridge.registerMethod(1831324941, () => this.listPlatforms()); // ListPlatforms
        this.bridge.registerMethod(1227214993, platformID => this.installPlatform(platformID)); // InstallPlatform
        this.bridge.registerMethod(1589962904, platformID => this.uninstallPlatform(platformID)); // UninstallPlatform
        this.bridge.registerMethod(68105208, () => this.arePlatformsUpgradable()); // ArePlatformsUpgradable
        this.bridge.registerMethod(1648435888, () => this.upgradeAllPlatforms()); // UpgradeAllPlatforms
        this.bridge.registerMethod(1170795022, () => this.listLibraries()); // ListLibraries
        this.bridge.registerMethod(737299757, (libraryId, version) => this.installLibrary(libraryId, version)); // InstallLibrary
        this.bridge.registerMethod(1990473546, libraryId => this.uninstallLibrary(libraryId)); // UninstallLibrary
        this.bridge.registerMethod(385889643, () => this.areLibrariesUpgradable()); // AreLibrariesUpgradable
        this.bridge.registerMethod(3334011971, () => this.upgradeAllLibraries()); // UpgradeAllLibraries
    }

    public async init(): Promise<void> {
        this.initialized = true;
    }

    public isInitialized(): boolean {
        return this.initialized;
    }

    public getVersion(): string {
        return this.version;
    }

    public async listBoards(): Promise<BoardListItem[]> {
        const result: BoardListItem[] = [];
        for (const [_, port] of this.ports.entries()) {
            const matching: Array<{ name: string; fqbn: string }> = [];
            if (port.connectedBoard) {
                matching.push({
                    name: port.connectedBoard.name,
                    fqbn: port.connectedBoard.fqbn
                });
            }
            result.push({
                port: port.address,
                hardware_id: port.hardwareId || '',
                protocol: port.protocol,
                properties: port.properties || {},
                matching: matching
            });
        }
        return result;
    }

    public async listInstalledDevices(): Promise<InstalledDeviceItem[]> {
        return this.installedBoards.map(board => ({
            name: board.name,
            fqbn: board.fqbn
        }));
    }

    public async compileCode(code: string, board: { fqbn: string; name?: string }): Promise<string> {
        if (code === undefined || code === null) {
            throw new Error('No sketch code provided for compilation');
        }
        if (!board?.fqbn) {
            throw new Error('Target board FQBN is required for compilation');
        }

        // Check if platform is installed
        const platformId = board.fqbn.split(':').slice(0, 2).join(':');
        const platform = this.platforms.get(platformId);
        if (!platform?.installed) {
            throw new Error(`Platform '${platformId}' is not installed for board '${board.fqbn}'`);
        }

        // Check syntax error triggers
        if (this.compileSyntaxErrorTrigger) {
            if (typeof this.compileSyntaxErrorTrigger === 'string' && code.includes(this.compileSyntaxErrorTrigger)) {
                throw new Error(`Compilation error: syntax error near '${this.compileSyntaxErrorTrigger}' in sketch.ino:14:5`);
            } else if (this.compileSyntaxErrorTrigger instanceof RegExp && this.compileSyntaxErrorTrigger.test(code)) {
                throw new Error(`Compilation error: syntax error in sketch.ino: error matching ${this.compileSyntaxErrorTrigger}`);
            }
        }

        // Simple syntax validator: check for unbalanced braces or invalid statements
        if (code.includes('SYNTAX_ERROR') || code.includes('invalid_syntax_error();') || code.includes('undeclared_function();')) {
            throw new Error("Compilation error: 'undeclared_function' was not declared in this scope in sketch.ino:22:3");
        }

        // Validate library dependencies (#include <...>)
        const includeRegex = /#include\s+[<"]([^>"]+)[>"]/g;
        const builtInHeaders = ['Arduino.h', 'WiFi.h', 'SPI.h', 'Wire.h', 'EEPROM.h', 'SoftwareSerial.h', 'HID.h'];
        for (const match of code.matchAll(includeRegex)) {
            const header = match[1];
            if (!builtInHeaders.includes(header)) {
                const libName = header.replace('.h', '');
                const lib = this.libraries.get(libName) || Array.from(this.libraries.values()).find(l => l.headerFile === header);
                if (!lib?.installed) {
                    throw new Error(`Compilation error: ${header}: No such file or directory. Please install the required library.`);
                }
            }
        }

        this.compileCount++;
        const timestamp = Date.now().toString();
        const tmpDir = `/tmp/ardublocks-sketch-${timestamp}`;
        this.lastBuildDir = tmpDir;
        return tmpDir;
    }

    public async uploadCode(sketchPath: string, board: { fqbn: string; name?: string }, port: string): Promise<void> {
        if (!sketchPath) {
            throw new Error('Sketch path is required for upload');
        }
        if (!board?.fqbn) {
            throw new Error('Board FQBN is required for upload');
        }
        if (!port) {
            throw new Error('Upload port is required');
        }

        // Check port existence
        const virtualPort = this.ports.get(port);
        if (!virtualPort) {
            throw new Error(`Port '${port}' not found. Verify hardware connection.`);
        }

        // Check if port is locked by another process
        if (this.portBusyTrigger === port || virtualPort.isLocked || (this.activeSerialPort === port && !this.allowPortSharingDuringUpload)) {
            throw new Error(`Cannot open port '${port}': Device or resource busy. Close active serial connections.`);
        }

        if (this.uploadTimeoutTrigger === port) {
            throw new Error(`avrdude: stk500_recv(): programmer is not responding on port ${port}. Bootloader sync timeout.`);
        }

        if (this.uploadFailureTrigger === port) {
            throw new Error(`Upload failed on port ${port}: flashing verification mismatch at address 0x0000.`);
        }

        this.uploadCount++;
    }

    public async openSerial(port: string, baudRate: number = 9600): Promise<void> {
        if (this.activeSerialPort !== null) {
            throw new Error('serial monitor is already open');
        }

        if (!port) {
            throw new Error('Serial port address is required');
        }

        const validPort = this.ports.get(port);
        if (!validPort) {
            throw new Error(`Cannot open serial port '${port}': Port not found`);
        }

        const supportedBauds = [300, 1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600];
        if (!supportedBauds.includes(baudRate)) {
            throw new Error(`Unsupported baud rate: ${baudRate}`);
        }

        this.activeSerialPort = port;
        this.activeSerialBaudRate = baudRate;
    }

    public async closeSerial(): Promise<void> {
        if (this.activeSerialPort === null) {
            throw new Error('serial monitor is not open');
        }
        this.activeSerialPort = null;
    }

    public async sendSerial(data: string): Promise<void> {
        if (this.activeSerialPort === null) {
            throw new Error('serial monitor is not open');
        }

        this.serialTxHistory.push(data);

        // Echo response or sensor command loop
        if (data.trim() === 'PING') {
            this.emitSerialData('PONG\n');
        } else if (data.trim() === 'START_STREAM') {
            this.emitSerialData('STREAM_STARTED\n');
            this.emitSerialData('A0: 512\n');
            this.emitSerialData('A0: 520\n');
        } else if (data.trim() === 'GET_VERSION') {
            this.emitSerialData('ARDUBLOCKS_FIRMWARE_V1.0\n');
        }
    }

    public isSerialOpen(): boolean {
        return this.activeSerialPort !== null;
    }

    public async updateBaudRate(baudRate: number): Promise<void> {
        if (this.activeSerialPort === null) {
            throw new Error('serial monitor is not open');
        }
        const supportedBauds = [300, 1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600];
        if (!supportedBauds.includes(baudRate)) {
            throw new Error(`Unsupported baud rate: ${baudRate}`);
        }
        this.activeSerialBaudRate = baudRate;
    }

    /**
     * Helper to simulate device emitting incoming serial data to Wails frontend.
     */
    public emitSerialData(data: string): void {
        this.serialRxBuffer.push(data);
        this.bridge.emit('serial-data', data);
    }

    public async listPlatforms(): Promise<PlatformListItem[]> {
        return Array.from(this.platforms.values()).map(p => ({
            id: p.id,
            installedVersion: p.installed ? p.installedVersion || '' : '',
            latestVersion: p.latestVersion || '1.0.0',
            name: p.name,
            installed: p.installed
        }));
    }

    public async installPlatform(platformID: string): Promise<void> {
        let platform = this.platforms.get(platformID);
        if (!platform) {
            platform = {
                id: platformID,
                name: platformID,
                installed: true,
                installedVersion: '1.0.0',
                latestVersion: '1.0.0'
            };
            this.platforms.set(platformID, platform);
        } else {
            platform.installed = true;
            platform.installedVersion = platform.latestVersion || '1.0.0';
        }
    }

    public async uninstallPlatform(platformID: string): Promise<void> {
        const platform = this.platforms.get(platformID);
        if (platform) {
            platform.installed = false;
            platform.installedVersion = '';
        }
    }

    public async arePlatformsUpgradable(): Promise<boolean> {
        for (const p of this.platforms.values()) {
            if (p.installed && p.installedVersion !== p.latestVersion) {
                return true;
            }
        }
        return false;
    }

    public async upgradeAllPlatforms(): Promise<void> {
        for (const p of this.platforms.values()) {
            if (p.installed) {
                p.installedVersion = p.latestVersion;
            }
        }
    }

    public async listLibraries(): Promise<LibraryListItem[]> {
        return Array.from(this.libraries.values())
            .filter(l => l.installed)
            .map(l => ({
                name: l.name,
                version: l.version,
                author: l.author || '',
                sentence: l.sentence || ''
            }));
    }

    public async installLibrary(libraryId: string, version?: string): Promise<void> {
        let lib = this.libraries.get(libraryId);
        if (!lib) {
            lib = {
                name: libraryId,
                version: version || '1.0.0',
                installed: true,
                headerFile: `${libraryId}.h`
            };
            this.libraries.set(libraryId, lib);
        } else {
            lib.installed = true;
            if (version) {
                lib.version = version;
            }
        }
    }

    public async uninstallLibrary(libraryId: string): Promise<void> {
        const lib = this.libraries.get(libraryId);
        if (lib) {
            lib.installed = false;
        }
    }

    public async areLibrariesUpgradable(): Promise<boolean> {
        for (const l of this.libraries.values()) {
            if (l.installed && l.latestVersion && l.version !== l.latestVersion) {
                return true;
            }
        }
        return false;
    }

    public async upgradeAllLibraries(): Promise<void> {
        for (const l of this.libraries.values()) {
            if (l.installed && l.latestVersion) {
                l.version = l.latestVersion;
            }
        }
    }

    // Inspection & State Management Helpers
    public addPort(port: VirtualPort): void {
        this.ports.set(port.address, port);
    }

    public removePort(address: string): void {
        this.ports.delete(address);
    }

    public getActiveSerialPort(): string | null {
        return this.activeSerialPort;
    }

    public getActiveSerialBaudRate(): number {
        return this.activeSerialBaudRate;
    }

    public getCompileCount(): number {
        return this.compileCount;
    }

    public getUploadCount(): number {
        return this.uploadCount;
    }

    public getLastBuildDir(): string | null {
        return this.lastBuildDir;
    }

    public getTxHistory(): string[] {
        return [...this.serialTxHistory];
    }

    public reset(): void {
        this.ports.clear();
        this.platforms.clear();
        this.libraries.clear();
        this.installedBoards = [];
        this.activeSerialPort = null;
        this.activeSerialBaudRate = 9600;
        this.serialRxBuffer = [];
        this.serialTxHistory = [];
        this.compileCount = 0;
        this.uploadCount = 0;
        this.lastBuildDir = null;
        this.compileSyntaxErrorTrigger = null;
        this.uploadTimeoutTrigger = null;
        this.uploadFailureTrigger = null;
        this.portBusyTrigger = null;
        this.populateDefaults();
        this.registerIpcBindings();
    }
}
