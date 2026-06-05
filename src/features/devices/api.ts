import { Device } from '@/contracts/types/Devices';
import { ApiMap, ApiRoute, Method } from '../link/types';

/**  
 * Defines the API routes for interacting with the device management backend.
 * @see ApiMap
 * @see ApiRoute
*/
export const DeviceApi = {
    prefix: 'device',
    routes: {
        list: { method: Method.GET } as ApiRoute<void, Device[]>,
        'by-fqbn': { method: Method.GET } as ApiRoute<{ fqbn: string }, Device | null>
    }
} satisfies ApiMap;
