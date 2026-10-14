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
		await BlockGui.init();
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
	 * Uses native Wails SaveFile dialog on desktop, or browser file download fallback in Web mode.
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

			// 1. Desktop native save dialog via Wails runtime
			try {
				const runtime = await import("@wailsio/runtime");
				if (runtime?.Dialogs && typeof runtime.Dialogs.SaveFile === "function") {
					const filePath = await runtime.Dialogs.SaveFile({
						Filename: "project.ab",
						Filters: [
							{ DisplayName: "Ardublocks Project (*.ab)", Pattern: "*.ab" },
							{ DisplayName: "JSON (*.json)", Pattern: "*.json" },
						],
					});
					if (filePath) {
						const res = await fetch("/api/project/save", {
							method: "POST",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify({ path: filePath, content: jsonString }),
						});
						if (!res.ok) {
							throw new Error(`Save failed: ${await res.text()}`);
						}
						return;
					} else {
						// User cancelled dialog
						return;
					}
				}
			} catch (err) {
				console.warn("Desktop SaveFile dialog failed, trying web fallback:", err);
			}

			// 2. Web fallback: File System Access API
			if (typeof window !== "undefined" && "showSaveFilePicker" in window) {
				try {
					const handle = await (window as any).showSaveFilePicker({
						suggestedName: "project.ab",
						types: [
							{
								description: "Ardublocks Project",
								accept: { "application/json": [".ab", ".json"] },
							},
						],
					});
					const writable = await handle.createWritable();
					await writable.write(jsonString);
					await writable.close();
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
		} catch (err) {
			console.error("Save project failed:", err);
			alert(`Failed to save project: ${err}`);
		}
	}

	/**
	 * Prompts user to select an `.ab` or `.json` project file and restores workspace blocks, device, and language.
	 */
	async function loadProject() {
		try {
			// 1. Desktop native open dialog via Wails runtime
			try {
				const runtime = await import("@wailsio/runtime");
				if (runtime?.Dialogs && typeof runtime.Dialogs.OpenFile === "function") {
					const filePath = await runtime.Dialogs.OpenFile({
						Filters: [
							{ DisplayName: "Ardublocks Project (*.ab, *.json)", Pattern: "*.ab;*.json" },
						],
					});
					if (filePath && typeof filePath === "string") {
						const res = await fetch("/api/project/read", {
							method: "POST",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify({ path: filePath }),
						});
						if (res.ok) {
							const { content } = await res.json();
							await applyProjectData(JSON.parse(content));
							return;
						} else {
							throw new Error(await res.text());
						}
					} else if (!filePath) {
						// User cancelled
						return;
					}
				}
			} catch (err) {
				console.warn("Desktop OpenFile dialog failed, trying web fallback:", err);
			}

			// 2. Browser fallback: <input type="file">
			const input = document.createElement("input");
			input.type = "file";
			input.accept = ".ab,.json";
			input.onchange = async (e) => {
				const file = (e.target as HTMLInputElement).files?.[0];
				if (!file) return;
				try {
					const text = await file.text();
					await applyProjectData(JSON.parse(text));
				} catch (err) {
					console.error("Failed to load project", err);
					alert(m["app.failed_to_load_project"]());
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
