import { Device } from '@/contracts/types/Devices';
import { Service } from '@/features/link/frontend/Service';

/**
 * The `DeviceService` interface defines the contract for the extensions that interact with the {@link ./DeviceRegistry#DeviceRegistry|DeviceRegistry}.
 * It extends the generic {@link Service|`Service`} interface, providing only specific methods to the extensions to interact with the device management service.
 * This abstraction allows for a clear separation of concerns, ensuring that extensions can only access the functionality they need, while the underlying implementation details of how the device registry is managed and interacted with remain encapsulated within the service implementation.
 */
export interface DeviceService extends Service {
    listDevices(): Promise<Device[]>;
    getDeviceByFQBN(fqbn: string): Promise<Device | undefined>;
    getCurrentDevice(): Device | undefined;
    setCurrentDevice(fqbn: string): void;
}
