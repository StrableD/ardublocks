import type { ExtensionRuntime } from "@/features/extensions/frontend";
import type { EventBus } from "./EventBus";
import type { WorkspaceController } from "./WorkspaceController";
import type { CodingLanguage } from "@/features";
import type { CodeListener } from "./types";

export class CodeController {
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

	private update() {
		const code = this.runtime.generateCode(this.workspace.current);
		this.eventBus.emit("codeChanged", code);
	}

	onCodeChanged(listener: CodeListener) {
		this.eventBus.on("codeChanged", listener);
	}

	changeLanguage(language: CodingLanguage) {
		this.eventBus.emit("languageChanged", language);
	}
}
