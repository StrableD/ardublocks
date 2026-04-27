import type { Board } from '@/features/link/backend/proto_gen/cc/arduino/cli/commands/v1/Board';
import type { Port } from '@/features/link/backend/proto_gen/cc/arduino/cli/commands/v1/Port';

/**
 * Compile/upload board target contract.
 */
export type BoardTarget = Board & Partial<Port>;

/**
 * Cross-platform board communication capabilities.
 * Desktop, web and future mobile implementations can expose different transport adapters
 * while conforming to this operation-level contract.
 */
export interface BoardLinkRuntime {
    listBoards(): Promise<unknown[]>;
    compile(code: string, board: BoardTarget): Promise<string>;
    upload(buildPath: string, board: BoardTarget): Promise<void>;
    openSerial(options: { serialPort?: string; baudRate?: number }): Promise<void>;
    closeSerial(): Promise<void>;
    sendSerial(data: string): Promise<void>;
}
