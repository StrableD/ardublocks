import type { Board, BoardInfo, Library, Platform } from '../types';

/**
 * The `ArduinoService` interface defines the contract for the extensions that interact with the Arduino CLI.
 * It provides methods to interact with the Arduino CLI service.
 * This abstraction allows for a clear separation of concerns, ensuring that extensions can only access the functionality they need, while the underlying implementation details of how the Arduino CLI is managed and interacted with remain encapsulated within the service implementation.
 */
export interface ArduinoService {
    getVersion(): Promise<string>;
    isSerialOpen(): Promise<boolean>;
    listBoards(): Promise<BoardInfo[]>;
    listInstalledDevices(): Promise<Board[]>;
    listPlatforms(): Promise<Platform[]>;
    listLibraries(): Promise<Library[]>;
}
