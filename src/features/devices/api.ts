import { Device } from '@/contracts/types/Devices';
import { ApiMap, ApiRoute, Method } from '../link/types';

/**  
 * Defines the API contract and routes for querying device catalogs and board definitions.
 *
 * @see {@link ApiMap}
 * @see {@link ApiRoute}
 */
export const DeviceApi = {
    prefix: 'device',
    routes: {
        /** Retrieves the catalog list of all known/supported devices. */
        list: { method: Method.GET } as ApiRoute<void, Device[]>,
        /** Finds a specific device definition by its Fully Qualified Board Name (FQBN). */
        'by-fqbn': { method: Method.GET } as ApiRoute<{ fqbn: string }, Device | null>
    }
} satisfies ApiMap;

export type DeviceApi = typeof DeviceApi;
