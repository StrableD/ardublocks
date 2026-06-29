import { ApiMap, ApiRoute, Method } from '../link/types';
import { Library, Platform } from './backend/types';
import {
    Board,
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

/**
 * Defines the API routes for interacting with the Arduino CLI backend.
 * @see ApiMap
 * @see ApiRoute
 */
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
        listInstalledDevices: {
            method: Method.GET
        } as ApiRoute<void, Board[]>,
        installPlatform: {
            method: Method.POST
        } as ApiRoute<{ platform: string }, void>,
        listPlatforms: {
            method: Method.GET
        } as ApiRoute<void, Platform[]>,
        upgradeAllPlatforms: {
            method: Method.POST
        } as ApiRoute<void, void>,
        arePlatformsUpgradable: {
            method: Method.GET
        } as ApiRoute<void, boolean>,
        uninstallPlatform: {
            method: Method.POST
        } as ApiRoute<{ platform: string }, void>,
        listLibraries: {
            method: Method.GET
        } as ApiRoute<void, Library[]>,
        installLibrary: {
            method: Method.POST
        } as ApiRoute<{ libraryId: string; version?: string }, void>,
        uninstallLibrary: {
            method: Method.POST
        } as ApiRoute<{ libraryId: string }, void>,
        areLibrariesUpgradable: {
            method: Method.GET
        } as ApiRoute<void, boolean>,
        upgradeAllLibraries: {
            method: Method.POST
        } as ApiRoute<void, void>,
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
