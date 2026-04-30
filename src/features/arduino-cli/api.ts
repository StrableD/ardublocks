import { BoardInfo, SerialOptions } from "@/contracts/types/ArduinoService";
import { Board } from "./frontend";
import { CloseSerialResponse, CompileRequest, CompileResponse, InitRequest, InitResponse, IsReadyResponse, IsSerialOpenResponse, ListBoardsResponse, OpenSerialRequest, OpenSerialResponse, SendSerialRequest, SendSerialResponse, UpdateBaudRateRequest, UpdateBaudRateResponse, UploadRequest, UploadResponse, VersionResponse } from "../link/backend";

export type ArduinoApi = {
    init: {
        req: InitRequest;
        res: InitResponse;
    };
    isReady: {
        req: void;
        res: IsReadyResponse;
    };
    getVersion: {
        req: void;
        res: VersionResponse;
    };
    listBoards: {
        req: void;
        res: ListBoardsResponse;
    };
    installPlatform: {
        req: { platform_id: string };
        res: void;
    };
    listInstalledDevices: {
        req: void;
        res: Board[];
    };
    compileCode: {
        req: CompileRequest;
        res: CompileResponse;
    };
    uploadCode: {
        req: UploadRequest;
        res: UploadResponse;
    };
    openSerial: {
        req: OpenSerialRequest;
        res: OpenSerialResponse;
    },
    closeSerial: {
        req: void;
        res: CloseSerialResponse;
    },
    sendSerial: {
        req: SendSerialRequest;
        res: SendSerialResponse;
    },
    serialStatus: {
        req: void;
        res: IsSerialOpenResponse;
    },
    updateBaudRate: {
        req: UpdateBaudRateRequest;
        res: UpdateBaudRateResponse
    }
};
