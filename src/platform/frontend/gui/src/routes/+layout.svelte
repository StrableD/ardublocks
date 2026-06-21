<script lang="ts">
    import './layout.css';
    import favicon from '$lib/assets/favicon.svg';
    import { browser } from '$app/environment';
    import { ModeWatcher } from "mode-watcher";
    import { settings } from '$lib/settings.svelte';
    import { onMount } from 'svelte';
    import { workspaceNode } from '$lib/stores/workspaceStore.js';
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
                onNewProject={() => console.log('New Project')}
                onSaveProject={() => console.log('Save Project')}
                onLoadProject={() => console.log('Load Project')}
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
