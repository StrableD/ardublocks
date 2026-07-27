import { type ApiMap, type ApiRoute, Method } from '@ardublocks/link';
import type { Device } from './types';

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
        'by-fqbn': { method: Method.GET } as ApiRoute<{ fqbn: string }, Device | undefined>
    }
} satisfies ApiMap;

export type DeviceApi = typeof DeviceApi;
