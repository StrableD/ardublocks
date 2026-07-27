import { type ApiMap, type ApiRoute, Method } from '@ardublocks/link';
import type { Library, Platform } from './backend/types';
import type {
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
 * Defines the API contract and routes for interacting with the Arduino CLI backend service.
 * Supports board discovery, platform & library management, compilation, sketch uploading,
 * and serial monitor communications.
 *
 * @see {@link ApiMap}
 * @see {@link ApiRoute}
 */
export const ArduinoApi = {
    prefix: 'arduino',
    routes: {
        /** Initializes the Arduino CLI daemon / gRPC instance. */
        init: {
            method: Method.POST
        } as ApiRoute<InitRequest, InitResponse>,
        /** Checks whether the Arduino CLI backend service is initialized and ready. */
        isReady: {
            method: Method.GET
        } as ApiRoute<void, IsReadyResponse>,
        /** Retrieves the version string of the underlying Arduino CLI executable. */
        getVersion: {
            method: Method.GET
        } as ApiRoute<void, VersionResponse>,
        /** Lists currently detected physical boards connected via USB/serial. */
        listBoards: {
            method: Method.GET
        } as ApiRoute<void, ListBoardsResponse>,
        /** Lists all installed boards / cores recognized by Arduino CLI. */
        listInstalledDevices: {
            method: Method.GET
        } as ApiRoute<void, Board[]>,
        /** Installs an Arduino board platform package by name (e.g. `arduino:avr`). */
        installPlatform: {
            method: Method.POST
        } as ApiRoute<{ platform: string }, void>,
        /** Lists installed core platforms. */
        listPlatforms: {
            method: Method.GET
        } as ApiRoute<void, Platform[]>,
        /** Upgrades all installed Arduino platforms to their latest available versions. */
        upgradeAllPlatforms: {
            method: Method.POST
        } as ApiRoute<void, void>,
        /** Checks whether any installed platforms have newer versions available. */
        arePlatformsUpgradable: {
            method: Method.GET
        } as ApiRoute<void, boolean>,
        /** Uninstalls an Arduino core platform package. */
        uninstallPlatform: {
            method: Method.POST
        } as ApiRoute<{ platform: string }, void>,
        /** Lists all installed Arduino libraries. */
        listLibraries: {
            method: Method.GET
        } as ApiRoute<void, Library[]>,
        /** Installs an Arduino library by name and optional version. */
        installLibrary: {
            method: Method.POST
        } as ApiRoute<{ libraryId: string; version?: string }, void>,
        /** Uninstalls an Arduino library. */
        uninstallLibrary: {
            method: Method.POST
        } as ApiRoute<{ libraryId: string }, void>,
        /** Checks whether any installed libraries have newer versions available. */
        areLibrariesUpgradable: {
            method: Method.GET
        } as ApiRoute<void, boolean>,
        /** Upgrades all installed Arduino libraries. */
        upgradeAllLibraries: {
            method: Method.POST
        } as ApiRoute<void, void>,
        /** Compiles Arduino C/C++ sketch source code for a specific board. */
        compileCode: {
            method: Method.POST
        } as ApiRoute<CompileRequest, CompileResponse>,
        /** Uploads a compiled sketch binary to a target board and port. */
        uploadCode: {
            method: Method.POST
        } as ApiRoute<UploadRequest, UploadResponse>,
        /** Opens a serial monitor connection on a specified port and baud rate. */
        openSerial: {
            method: Method.POST
        } as ApiRoute<OpenSerialRequest, OpenSerialResponse>,
        /** Closes the active serial monitor connection. */
        closeSerial: {
            method: Method.POST
        } as ApiRoute<void, CloseSerialResponse>,
        /** Transmits data over the active serial monitor connection. */
        sendSerial: {
            method: Method.POST
        } as ApiRoute<SendSerialRequest, SendSerialResponse>,
        /** Checks whether a serial monitor connection is currently open. */
        serialStatus: {
            method: Method.GET
        } as ApiRoute<void, IsSerialOpenResponse>,
        /** Updates the baud rate of the currently open serial monitor connection. */
        updateBaudRate: {
            method: Method.POST
        } as ApiRoute<UpdateBaudRateRequest, UpdateBaudRateResponse>
    }
} satisfies ApiMap;

export type ArduinoApi = typeof ArduinoApi;

