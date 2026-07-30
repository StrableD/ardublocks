import { Service } from '@/features/link/frontend/Service';
import { Board } from '../types';
import { BoardInfo, Library, Platform } from '../backend/types';

/**
 * The `ArduinoService` interface defines the contract for the extensions that interact with the Arduino CLI.
 * It extends the generic {@link Service|`Service`} interface, providing only specific methods to the extensions to interact with the Arduino cli service.
 * This abstraction allows for a clear separation of concerns, ensuring that extensions can only access the functionality they need, while the underlying implementation details of how the Arduino CLI is managed and interacted with remain encapsulated within the service implementation.
 */
export interface ArduinoService extends Service {
    getVersion(): Promise<string>;
    isSerialOpen(): Promise<boolean>;
    listBoards(): Promise<BoardInfo[]>;
    listInstalledDevices(): Promise<Board[]>;
    listPlatforms(): Promise<Platform[]>;
    listLibraries(): Promise<Library[]>;
}
