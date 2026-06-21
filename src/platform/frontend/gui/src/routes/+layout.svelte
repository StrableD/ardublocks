<script lang="ts">
    import './layout.css';
    import favicon from '$lib/assets/favicon.svg';
    import { browser } from '$app/environment';
    import { ModeWatcher } from "mode-watcher";
    import { settings } from '$lib/settings.svelte';
    import { onMount } from 'svelte';
    import { workspaceNode } from '$lib/stores/workspaceStore.js';
    import { selectedDevice, selectedLanguage } from '$lib/stores/projectStore.js';
    import FileDropdown from '$lib/components/project/FileDropdown.svelte';
    import { Settings } from '@lucide/svelte';
    import { Button } from '$lib/components/ui/button';
    import SettingsSheet from '$lib/components/settings/SettingsSheet.svelte';
    import ProjectSettings from '$lib/components/project/ProjectSettings.svelte';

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

    onMount(async () => {
        if (!browser) return;
        const { BlockGui } = await import('@/platform/frontend/blockGui');
        const detachedElement = document.createElement('div');
        detachedElement.style.width = '100%';
        detachedElement.style.height = '100%';

        await BlockGui.init(detachedElement, (code) => {
            console.log("Generierter Code:", code);
        });

        workspaceNode.set(detachedElement);
        
        isAppReady = true;
    });

    settings.initSync();

    let { children } = $props();

    async function saveProject() {
        const { BlockGui } = await import('@/platform/frontend/blockGui');
        const gui = await BlockGui.init();
        const workspaceState = gui.getWorkspaceState();
        const projectData = {
            workspace: workspaceState,
            fqbn: $selectedDevice ? $selectedDevice.getFQBN() : null,
            language: $selectedLanguage || 'arduino'
        };
        const blob = new Blob([JSON.stringify(projectData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'project.ab';
        a.click();
        URL.revokeObjectURL(url);
    }

    async function loadProject() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.ab,.json';
        input.onchange = async (e) => {
            const file = (e.target as HTMLInputElement).files?.[0];
            if (!file) return;
            const text = await file.text();
            try {
                const projectData = JSON.parse(text);
                const { BlockGui } = await import('@/platform/frontend/blockGui');
                const gui = await BlockGui.init();
                if (projectData.workspace) {
                    gui.loadWorkspaceState(projectData.workspace);
                }
                
                if (projectData.fqbn) {
                    const device = await gui.getDeviceByFqbn(projectData.fqbn);
                    if (device) {
                        $selectedDevice = device;
                    }
                }
                
                if (projectData.language) {
                    $selectedLanguage = projectData.language;
                    gui.changeLanguage(projectData.language as any);
                }
            } catch (err) {
                console.error("Failed to load project", err);
                alert("Failed to load project");
            }
        };
        input.click();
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
                    import('@/platform/frontend/blockGui').then(({ BlockGui }) => {
                        BlockGui.init().then(gui => {
                            gui.loadWorkspaceState({});
                                $selectedDevice = undefined;
                                $selectedLanguage = undefined;
                            }
                        );
                    }); 
                }}
                onSaveProject={saveProject}
                onLoadProject={loadProject}
            />
        </div>

        <ProjectSettings />
    
        <Button variant="outline" size="icon-lg" onclick={() => (settingsOpen = true)}>
            <Settings />
        </Button>
    </header>

    <SettingsSheet bind:open={settingsOpen} />

    <main class="flex-1 min-h-0 overflow-hidden px-4 pb-4">
    {@render children()}
    </main>
</div>
{:else}
    <div class="flex h-screen w-full items-center justify-center">
        <p class="text-lg">Loading...</p>
    </div>
{/if}
