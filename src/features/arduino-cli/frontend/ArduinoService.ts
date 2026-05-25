import { Service } from '@/features/link/frontend/Service';
import { Board } from '../types';
import { BoardInfo } from '../backend/types';

export interface ArduinoService extends Service {
    getVersion(): Promise<string>;
    isSerialOpen(): Promise<boolean>;
    listBoards(): Promise<BoardInfo[]>;
    listInstalledDevices(): Promise<Board[]>;
}
