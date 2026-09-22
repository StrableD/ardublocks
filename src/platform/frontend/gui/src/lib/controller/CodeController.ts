import type { ExtensionRuntime } from "@/features/extensions/frontend";
import type { EventBus } from "./EventBus";
import type { WorkspaceController } from "./WorkspaceController";
import type { CodingLanguage } from "@/features";
import type { CodeListener } from "./types";

/**
 * Controller responsible for managing code generation from the Blockly workspace
 * and handling coding language changes.
 */
export class CodeController {
	/**
	 * Creates a new CodeController instance.
	 * @param runtime - The extension runtime used to generate code.
	 * @param workspace - The workspace controller managing the current Blockly state.
	 * @param eventBus - The event bus for cross-component communication.
	 */
	constructor(
		private runtime: ExtensionRuntime,
		private workspace: WorkspaceController,
		private eventBus: EventBus,
	) {
		eventBus.on("workspaceChanged", () => {
			this.update();
		});
		eventBus.on("workspaceOpened", () => {
			this.update();
		});
		eventBus.on("languageChanged", (language) => {
			runtime.updateLanguage(language);
			this.update();
		});
	}

	/**
	 * Generates the current code and emits it via the event bus.
	 */
	private update() {
		const code = this.runtime.generateCode(this.workspace.current);
		this.eventBus.emit("codeChanged", code);
	}

	/**
	 * Registers a listener that is called whenever the generated code changes.
	 * @param listener - The callback to execute with the new code string.
	 */
	onCodeChanged(listener: CodeListener) {
		this.eventBus.on("codeChanged", listener);
	}

	/**
	 * Requests a change to the current coding language.
	 * @param language - The new coding language to use.
	 */
	changeLanguage(language: CodingLanguage) {
		this.eventBus.emit("languageChanged", language);
	}
}
