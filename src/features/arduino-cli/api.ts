import { ApiMap, ApiRoute, Method } from '../link/types';
import { Board } from './frontend';
import {
    CloseSerialResponse,
    CompileRequest,
    CompileResponse,
    InitRequest,
    InitResponse,
    IsReadyResponse,
    IsSerialOpenResponse,
    ListBoardsResponse,
    OpenSerialRequest,
    OpenSerialResponse,
    SendSerialRequest,
    SendSerialResponse,
    UpdateBaudRateRequest,
    UpdateBaudRateResponse,
    UploadRequest,
    UploadResponse,
    VersionResponse
} from './types';

export const ArduinoApi = {
    prefix: 'arduino',
    routes: {
        init: {
            method: Method.POST
        } as ApiRoute<InitRequest, InitResponse>,
        isReady: {
            method: Method.GET
        } as ApiRoute<void, IsReadyResponse>,
        getVersion: {
            method: Method.GET
        } as ApiRoute<void, VersionResponse>,
        listBoards: {
            method: Method.GET
        } as ApiRoute<void, ListBoardsResponse>,
        installPlatform: {
            method: Method.POST
        } as ApiRoute<{ platform: string }, void>,
        listInstalledDevices: {
            method: Method.GET
        } as ApiRoute<void, Board[]>,
        compileCode: {
            method: Method.POST
        } as ApiRoute<CompileRequest, CompileResponse>,
        uploadCode: {
            method: Method.POST
        } as ApiRoute<UploadRequest, UploadResponse>,
        openSerial: {
            method: Method.POST
        } as ApiRoute<OpenSerialRequest, OpenSerialResponse>,
        closeSerial: {
            method: Method.POST
        } as ApiRoute<void, CloseSerialResponse>,
        sendSerial: {
            method: Method.POST
        } as ApiRoute<SendSerialRequest, SendSerialResponse>,
        serialStatus: {
            method: Method.GET
        } as ApiRoute<void, IsSerialOpenResponse>,
        updateBaudRate: {
            method: Method.POST
        } as ApiRoute<UpdateBaudRateRequest, UpdateBaudRateResponse>
    }
} satisfies ApiMap;
