<!--
  @component
  Layout
  
  Root layout component for ArduBlocks GUI, initializing the BlockGui subsystem,
  configuring global environment variables, syncing settings and language preferences,
  and handling global file operations (save/load project).
-->
<script lang="ts">
	import { getLocale, setLocale } from "$lib/paraglide/runtime";
	import * as m from "$lib/paraglide/messages.js";
	import "./layout.css";
	import favicon from "$lib/assets/favicon.svg";
	import { browser } from "$app/environment";
	import { ModeWatcher } from "mode-watcher";
	import { settings } from "$lib/settings.svelte";
	import { onMount } from "svelte";
	import {
		selectedDevice,
		selectedLanguage,
	} from "$lib/stores/projectStore.js";
	import FileDropdown from "$lib/components/project/FileDropdown.svelte";
	import { Settings } from "@lucide/svelte";
	import { Button } from "$lib/components/ui/button";
	import SettingsSheet from "$lib/components/settings/SettingsSheet.svelte";
	import ProjectSettings from "$lib/components/project/ProjectSettings.svelte";

	if (browser) {
		(
			window as Window & {
				__ARDUBLOCKS_ENV__?: {
					BACKEND_API_URL?: string;
					NODE_ENV?: string;
					PORT?: string;
				};
			}
		).__ARDUBLOCKS_ENV__ = {
			BACKEND_API_URL: import.meta.env.VITE_BACKEND_API_URL,
			NODE_ENV: import.meta.env.MODE,
			PORT: import.meta.env.VITE_PORT,
		};
	}

	var isAppReady = $state(false);
	let settingsOpen = $state(false);

	/**
	 * Bootstraps the BlockGui subsystem on client-side mount.
	 */
	onMount(async () => {
		if (!browser) return;
		const { BlockGui } = await import("$lib/controller/BlockGui");
		const gui = await BlockGui.init();
		gui.setLocale(settings.value.language);
		isAppReady = true;
	});

	settings.initSync();

	if (browser) {
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		setLocale(settings.value.language as any, { reload: false });
	}

	/**
	 * Synchronizes document language attribute with Paraglide locale.
	 */
	$effect(() => {
		if (browser) {
			document.documentElement.lang = getLocale();
		}
	});

	let { children } = $props();

	async function applyProjectData(projectData: any) {
		const { BlockGui } = await import("$lib/controller/BlockGui");
		const gui = await BlockGui.init();

		if (projectData.workspace) {
			gui.workspace.loadState(projectData.workspace);
		}

		if (projectData.fqbn) {
			const device = await gui.device.getDevice(projectData.fqbn);

			if (device) {
				$selectedDevice = device;
				gui.device.setCurrentDevice(device.getFQBN());
			}
		}

		if (projectData.language) {
			$selectedLanguage = projectData.language;
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			gui.code.changeLanguage(projectData.language as any);
		}
	}

	/**
	 * Serializes current workspace state, target device FQBN, and language into a `.ab` JSON project file.
	 * Uses native Wails SaveFile dialog on desktop, or browser File System Access / download fallback in Web mode.
	 */
	async function saveProject() {
		try {
			const { BlockGui } = await import("$lib/controller/BlockGui");
			const gui = await BlockGui.init();
			let workspaceState: any = {};
			try {
				workspaceState = gui.workspace.getState();
			} catch (err) {
				console.warn("Could not get workspace state:", err);
			}

			const projectData = {
				workspace: workspaceState,
				fqbn: $selectedDevice ? $selectedDevice.getFQBN() : null,
				language: $selectedLanguage || "arduino",
			};
			const jsonString = JSON.stringify(projectData, null, 2);

			// 1. Desktop native save via Wails RPC (invokes OS native SaveFileDialog with .ab enforcement)
			try {
				const { Call, Dialogs } = await import("@wailsio/runtime");
				const res = await Call.ByName("ardublocks/packages/core/backend.ProjectService.SaveProject", jsonString);
				if (res?.cancelled) {
					return;
				}
				if (res?.success) {
					try {
						await Dialogs.Info({ Title: "Ardublocks", Message: m["app.project_saved"]() });
					} catch {
						alert(m["app.project_saved"]());
					}
					return;
				}
			} catch (err: any) {
				if (err?.message && !err.message.includes("ReferenceError") && !err.message.includes("not available")) {
					alert(m["app.failed_to_save_project"]({ error: err.message }));
					return;
				}
				console.warn("Desktop native save failed or unavailable, trying browser fallback:", err);
			}

			// 2. Web fallback: File System Access API
			if (typeof window !== "undefined" && "showSaveFilePicker" in window) {
				try {
					const handle = await (window as any).showSaveFilePicker({
						suggestedName: "project.ab",
						types: [
							{
								description: "Ardublocks Project (*.ab)",
								accept: { "application/vnd.ardublocks+json": [".ab"], "application/json": [".ab"] },
							},
						],
					});
					const writable = await handle.createWritable();
					await writable.write(jsonString);
					await writable.close();
					alert(m["app.project_saved"]());
					return;
				} catch (err: any) {
					if (err.name === "AbortError") return;
				}
			}

			// 3. Fallback: DOM anchor download attached to body
			const blob = new Blob([jsonString], { type: "application/json" });
			const url = URL.createObjectURL(blob);
			const a = document.createElement("a");
			a.href = url;
			a.download = "project.ab";
			a.style.display = "none";
			document.body.appendChild(a);
			a.click();
			setTimeout(() => {
				document.body.removeChild(a);
				URL.revokeObjectURL(url);
			}, 1000);
			alert(m["app.project_saved"]());
		} catch (err: any) {
			console.error("Save project failed:", err);
			alert(m["app.failed_to_save_project"]({ error: err?.message || String(err) }));
		}
	}

	/**
	 * Prompts user to select a valid `.ab` project file and restores workspace blocks, device, and language.
	 * Uses native Wails OpenFile dialog on desktop, or browser file picker fallback in Web mode.
	 */
	async function loadProject() {
		try {
			// 1. Desktop native open via Wails RPC (invokes OS native OpenFileDialog with .ab filter and validation)
			try {
				const { Call, Dialogs } = await import("@wailsio/runtime");
				const res = await Call.ByName("ardublocks/packages/core/backend.ProjectService.LoadProject");
				if (res?.cancelled) {
					return;
				}
				if (res?.success && res.content) {
					let data: any;
					try {
						data = JSON.parse(res.content);
					} catch {
						alert(m["app.invalid_project_file"]());
						return;
					}
					if (!data || typeof data !== "object" || !data.workspace) {
						alert(m["app.invalid_project_file"]());
						return;
					}
					await applyProjectData(data);
					try {
						await Dialogs.Info({ Title: "Ardublocks", Message: m["app.project_loaded"]() });
					} catch {
						alert(m["app.project_loaded"]());
					}
					return;
				}
			} catch (err: any) {
				if (err?.message && !err.message.includes("ReferenceError") && !err.message.includes("not available")) {
					alert(err.message || m["app.failed_to_load_project"]());
					return;
				}
				console.warn("Desktop native read failed or unavailable, trying browser fallback:", err);
			}

			// 2. Browser fallback: <input type="file" accept=".ab">
			const input = document.createElement("input");
			input.type = "file";
			input.accept = ".ab";
			input.style.display = "none";
			document.body.appendChild(input);
			input.oncancel = () => {
				if (input.parentNode) document.body.removeChild(input);
			};
			input.onchange = async (e) => {
				try {
					const file = (e.target as HTMLInputElement).files?.[0];
					if (!file) return;

					// Validate file extension
					if (!file.name.toLowerCase().endsWith(".ab")) {
						alert(m["app.invalid_project_file"]());
						return;
					}

					const text = await file.text();
					let data: any;
					try {
						data = JSON.parse(text);
					} catch {
						alert(m["app.invalid_project_file"]());
						return;
					}

					// Validate workspace definition
					if (!data || typeof data !== "object" || !data.workspace) {
						alert(m["app.invalid_project_file"]());
						return;
					}

					await applyProjectData(data);
					alert(m["app.project_loaded"]());
				} catch (err) {
					console.error("Failed to load project", err);
					alert(m["app.failed_to_load_project"]());
				} finally {
					if (input.parentNode) {
						document.body.removeChild(input);
					}
				}
			};
			input.click();
		} catch (err) {
			console.error("Load project failed:", err);
			alert(m["app.failed_to_load_project"]());
		}
	}
</script>


<ModeWatcher />
<svelte:head><link rel="icon" href={favicon} /></svelte:head>

{#if isAppReady}
	<div class="flex flex-col h-screen">
		<header class="shrink-0 flex items-center justify-between gap-3 px-4 py-3">
			<div class="flex items-center gap-3">
				<h1 class="text-xl font-semibold">ArduBlocks</h1>

				<FileDropdown
					unsavedChanges={true}
					onNewProject={() => {
						import("$lib/controller/BlockGui").then(({ BlockGui }) => {
							BlockGui.init().then((gui) => {
								gui.workspace.loadState({});
								$selectedDevice = undefined;
								$selectedLanguage = undefined;
							});
						});
					}}
					onSaveProject={saveProject}
					onLoadProject={loadProject}
				/>
			</div>

			<ProjectSettings />

			<Button
				variant="outline"
				size="icon-lg"
				onclick={() => (settingsOpen = true)}><Settings /></Button
			>
		</header>

		<SettingsSheet bind:open={settingsOpen} />
		<main class="flex-1 min-h-0 overflow-hidden px-4 pb-4">
			{@render children()}
		</main>
	</div>
{:else}
	<div class="flex h-screen w-full items-center justify-center">
		<p class="text-lg">{m["app.loading"]()}</p>
	</div>
{/if}
