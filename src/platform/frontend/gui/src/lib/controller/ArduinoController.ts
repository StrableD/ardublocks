import type { ArduinoRuntime } from "@/features/arduino-cli/frontend";
import type { DeviceRuntime } from "@/features/devices/frontend";
import type { EventBus } from "./EventBus";
import type { Board, Port } from "@/features";
import type { SerialOptions } from "@/contracts/types/ArduinoService";

export class ArduinoController {
    constructor(private runtime: ArduinoRuntime, private eventBus: EventBus) {
        runtime.onSerialDataRecieved((data) => {
            this.eventBus.emit("serialDataReceived", data)
        })
    }

    compile(code: string, board: Board) {
        return this.runtime.compileCode(code, board)
    }

    upload(buildPath: string, board: Board & Port) {
        return this.runtime.uploadCode(buildPath, board)
    }

    isReady() {
        return this.runtime.isReady()
    }

    openSerial(onData: (data: string) => void, options?: SerialOptions) {
        this.eventBus.on('serialDataReceived', onData);
        return this.runtime.openSerial(options)
    }

    closeSerial() {
        return this.runtime.closeSerial();
    }

    sendSerial(data:string) {
        return this.runtime.sendSerial(data)
    }
}