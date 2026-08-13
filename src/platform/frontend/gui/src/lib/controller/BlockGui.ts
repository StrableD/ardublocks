import { createRuntimes, type Runtimes } from "@/features/link/frontend";
import { EventBus } from "./EventBus";
import type { BlockGuiOptions } from "./types";
import { WorkspaceController } from "./WorkspaceController";
import { DeviceController } from "./DeviceController";
import { ExtensionController } from "./ExtensionController";
import { ArduinoController } from "./ArduinoController";
import { CodeController } from "./CodeController";
import type { DeviceService } from "@/features/devices/frontend";
import type { ArduinoService } from "@/features/arduino-cli/frontend";
import { arduinoGenerator } from "@/features/extensions/generators/builtin/arduino";

export class BlockGui {
	private static instance?: BlockGui;
	readonly workspace: WorkspaceController;
	readonly extensions: ExtensionController;
	readonly device: DeviceController;
	readonly arduino: ArduinoController;
	readonly code: CodeController;

	private constructor(runtimes: Runtimes, options?: BlockGuiOptions) {
		const eventBus = new EventBus();
		this.workspace = new WorkspaceController(eventBus, options);

		this.extensions = new ExtensionController(
			runtimes.extension,
			runtimes.arduino,
			this.workspace,
			eventBus,
		);

		this.device = new DeviceController(
			runtimes.device,
			runtimes.arduino,
			eventBus,
		);

		this.arduino = new ArduinoController(runtimes.arduino, eventBus);

		this.code = new CodeController(
			runtimes.extension,
			this.workspace,
			eventBus,
		);

		eventBus.emit("initCompleted", undefined);
	}

	public static init(): Promise<BlockGui>;
	public static async init(options?: BlockGuiOptions): Promise<BlockGui> {
		if (!BlockGui.instance) {
			const runtimes = await createRuntimes();
			await runtimes.arduino.init({});
			await runtimes.device.init({});
			const arduinoService: ArduinoService = {
				getVersion: runtimes.arduino.getVersion.bind(runtimes.arduino),
				isSerialOpen: runtimes.arduino.isSerialOpen.bind(runtimes.arduino),
				listBoards: runtimes.arduino.listBoards.bind(runtimes.arduino),
				listInstalledDevices: runtimes.arduino.listInstalledDevices.bind(
					runtimes.arduino,
				),
				listLibraries: runtimes.arduino.listLibraries.bind(runtimes.arduino),
				listPlatforms: runtimes.arduino.listPlatforms.bind(runtimes.arduino),
			};
			const deviceService: DeviceService = {
				getDeviceByFQBN: runtimes.device.getDeviceByFqbn.bind(runtimes.device),
				listDevices: runtimes.device.listDevices.bind(runtimes.device),
				getCurrentDevice: runtimes.device.getCurrentDevice.bind(
					runtimes.device,
				),
				setCurrentDevice: runtimes.device.setCurrentDevice.bind(
					runtimes.device,
				),
			};
			await runtimes.extension.init({
				services: {
					arduino: arduinoService,
					device: deviceService,
				},
				generators: {
					arduino: arduinoGenerator,
				},
			});
			BlockGui.instance = new BlockGui(runtimes, options);
		}
		return BlockGui.instance;
	}
}
