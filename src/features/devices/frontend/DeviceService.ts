import { Device } from '@/contracts/types/Devices';
import { Service } from '@/features/link/frontend/Service';

export interface DeviceService extends Service {
    listDevices(): Promise<Device[]>;
    getDeviceByFQBN(fqbn: string): Promise<Device | undefined>;
}
