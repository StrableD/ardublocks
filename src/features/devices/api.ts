import { Device } from '@/contracts/types/Devices';
import { ApiMap, ApiRoute, Method } from '../link/types';

export const DeviceApi = {
    prefix: 'device',
    routes: {
        list: { method: Method.GET } as ApiRoute<void, Device[]>,
        'by-fqbn': { method: Method.GET } as ApiRoute<{ fqbn: string }, Device | null>
    }
} satisfies ApiMap;
