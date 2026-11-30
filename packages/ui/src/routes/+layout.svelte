<script lang="ts">
import type { CodingLanguage } from '@ardublocks/extensions/';
import { logger } from '@ardublocks/logging/frontend';
import * as m from '#lib/paraglide/messages.js';
import { getLocale, isLocale, setLocale } from '#lib/paraglide/runtime.js';
import './layout.css';
import { Settings } from '@lucide/svelte';
import { ModeWatcher } from 'mode-watcher';
import { onMount } from 'svelte';
import favicon from '#lib/assets/favicon.svg';
import FileDropdown from '#lib/components/project/FileDropdown.svelte';
import ProjectSettings from '#lib/components/project/ProjectSettings.svelte';
import SettingsSheet from '#lib/components/settings/SettingsSheet.svelte';
import { Button } from '#lib/components/ui/button/index.ts';
import { settings } from '#lib/settings.svelte.ts';
import { selectedDevice, selectedLanguage } from '#lib/stores/projectStore.js';
import { browser } from '$app/env';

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
        PORT: import.meta.env.VITE_PORT
    };
}

var isAppReady = $state(false);
let settingsOpen = $state(false);

/**
 * Bootstraps the BlockGui subsystem on client-side mount.
 */
onMount(async () => {
    if (!browser) {
        return;
    }
    const { BlockGui } = await import('#lib/controller/BlockGui.ts');
    const gui = await BlockGui.init();
    gui.setLocale(settings.value.language);
    isAppReady = true;
});

settings.initSync();

if (browser) {
    setLocale(isLocale(settings.value.language) ? settings.value.language : 'en', { reload: false });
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

interface ProjectData {
    workspace?: Record<string, unknown>;
    fqbn?: string | null;
    language?: string;
}

interface FilePickerFileHandle {
    createWritable(): Promise<{
        write(data: string): Promise<void>;
        close(): Promise<void>;
    }>;
}

interface WindowWithFilePicker extends Window {
    showSaveFilePicker?: (options?: unknown) => Promise<FilePickerFileHandle>;
}

async function applyProjectData(projectData: ProjectData) {
    const { BlockGui } = await import('#lib/controller/BlockGui.ts');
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
        gui.code.changeLanguage(projectData.language as CodingLanguage);
    }
}

/**
 * Serializes current workspace state, target device FQBN, and language into a `.ab` JSON project file.
 * Uses native Wails SaveFile dialog on desktop, or browser File System Access / download fallback in Web mode.
 */
async function saveProject() {
    try {
        const { BlockGui } = await import('#lib/controller/BlockGui.ts');
        const gui = await BlockGui.init();
        let workspaceState: Record<string, unknown> = {};
        try {
            workspaceState = gui.workspace.getState();
        } catch (err) {
            logger.warn('Could not get workspace state', { error: err instanceof Error ? err.message : String(err) });
        }

        const projectData: ProjectData = {
            workspace: workspaceState,
            fqbn: $selectedDevice ? $selectedDevice.getFQBN() : null,
            language: $selectedLanguage || 'arduino'
        };
        const jsonString = JSON.stringify(projectData, null, 2);

        // 1. Desktop native save via Wails RPC (invokes OS native SaveFileDialog with .ab enforcement)
        try {
            const { Call, Dialogs } = await import('@wailsio/runtime');
            const res = (await Call.ByName('ardublocks/packages/core/backend.ProjectService.SaveProject', jsonString)) as { cancelled?: boolean; success?: boolean } | undefined;
            if (res?.cancelled) {
                return;
            }
            if (res?.success) {
                try {
                    await Dialogs.Info({ Title: 'Ardublocks', Message: m['app.project_saved']() });
                } catch {
                    alert(m['app.project_saved']());
                }
                return;
            }
        } catch (err: unknown) {
            const errMsg = err instanceof Error ? err.message : String(err);
            if (errMsg && !errMsg.includes('ReferenceError') && !errMsg.includes('not available')) {
                alert(m['app.failed_to_save_project']({ error: errMsg }));
                return;
            }
            logger.warn('Desktop native save failed or unavailable, trying browser fallback', { error: errMsg });
        }

        // 2. Web fallback: File System Access API
        const win = window as WindowWithFilePicker;
        if (typeof window !== 'undefined' && win.showSaveFilePicker) {
            try {
                const handle = await win.showSaveFilePicker({
                    suggestedName: 'project.ab',
                    types: [
                        {
                            description: 'Ardublocks Project (*.ab)',
                            accept: {
                                'application/vnd.ardublocks+json': ['.ab'],
                                'application/json': ['.ab']
                            }
                        }
                    ]
                });
                const writable = await handle.createWritable();
                await writable.write(jsonString);
                await writable.close();
                alert(m['app.project_saved']());
                return;
            } catch (err: unknown) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return;
                }
            }
        }

        // 3. Fallback: DOM anchor download attached to body
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'project.ab';
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 1000);
        alert(m['app.project_saved']());
    } catch (err: unknown) {
        const errMsg = err instanceof Error ? err.message : String(err);
        logger.error('Save project failed', { error: errMsg });
        alert(m['app.failed_to_save_project']({ error: errMsg }));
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
            const { Call, Dialogs } = await import('@wailsio/runtime');
            const res = (await Call.ByName('ardublocks/packages/core/backend.ProjectService.LoadProject')) as
                | { cancelled?: boolean; success?: boolean; content?: string }
                | undefined;
            if (res?.cancelled) {
                return;
            }
            if (res?.success && res.content) {
                let data: ProjectData;
                try {
                    data = JSON.parse(res.content);
                } catch {
                    alert(m['app.invalid_project_file']());
                    return;
                }
                if (!data || typeof data !== 'object' || !data.workspace) {
                    alert(m['app.invalid_project_file']());
                    return;
                }
                await applyProjectData(data);
                try {
                    await Dialogs.Info({ Title: 'Ardublocks', Message: m['app.project_loaded']() });
                } catch {
                    alert(m['app.project_loaded']());
                }
                return;
            }
        } catch (err: unknown) {
            const errMsg = err instanceof Error ? err.message : String(err);
            if (errMsg && !errMsg.includes('ReferenceError') && !errMsg.includes('not available')) {
                alert(errMsg || m['app.failed_to_load_project']());
                return;
            }
            logger.warn('Desktop native read failed or unavailable, trying browser fallback', { error: errMsg });
        }

        // 2. Browser fallback: <input type="file" accept=".ab">
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.ab';
        input.style.display = 'none';
        document.body.appendChild(input);
        input.oncancel = () => {
            if (input.parentNode) {
                document.body.removeChild(input);
            }
        };
        input.onchange = async e => {
            try {
                const file = (e.target as HTMLInputElement).files?.[0];
                if (!file) {
                    return;
                }

                // Validate file extension
                if (!file.name.toLowerCase().endsWith('.ab')) {
                    alert(m['app.invalid_project_file']());
                    return;
                }

                const text = await file.text();
                let data: ProjectData;
                try {
                    data = JSON.parse(text);
                } catch {
                    alert(m['app.invalid_project_file']());
                    return;
                }

                // Validate workspace definition
                if (!data || typeof data !== 'object' || !data.workspace) {
                    alert(m['app.invalid_project_file']());
                    return;
                }

                await applyProjectData(data);
                alert(m['app.project_loaded']());
            } catch (err) {
                logger.error('Failed to load project', { error: err instanceof Error ? err.message : String(err) });
                alert(m['app.failed_to_load_project']());
            } finally {
                if (input.parentNode) {
                    document.body.removeChild(input);
                }
            }
        };
        input.click();
    } catch (err) {
        logger.error('Load project failed', { error: err instanceof Error ? err.message : String(err) });
        alert(m['app.failed_to_load_project']());
    }
}
</script>

<!--
  @component
  Layout
  
  Root layout component for ArduBlocks GUI, initializing the BlockGui subsystem,
  configuring global environment variables, syncing settings and language preferences,
  and handling global file operations (save/load project).
-->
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
						import("#lib/controller/BlockGui.ts").then(({ BlockGui }) => {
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
        onclick={() => settingsOpen = true}
      ><Settings /></Button>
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
