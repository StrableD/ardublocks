<script lang="ts">
    import { onMount } from 'svelte';
    import * as Blockly from 'blockly';
    import { init, installExtension, listExtensions } from '$lib/api/clients';

    let workspaceHost: HTMLDivElement | undefined;

    onMount(async () => {
        if (!workspaceHost) {
            return;
        }

        const { theme } = await import('@/platform/frontend/blockGui/theme');
        const workspace = Blockly.inject(workspaceHost, {
            toolbox: {
                kind: 'categoryToolbox',
                contents: []
            },
            renderer: 'zelos',
            theme: theme,
            sounds: false
        });
        init(workspace);
        await listExtensions()
        await installExtension("events");
    });

    const props = $props();
</script>

<div class="workspace-shell" {...props}>
    <div class="workspace-host">
        <div bind:this={workspaceHost}></div>
    </div>
</div>

<style>
    .workspace-shell {
        flex: 1 1 auto;
        height: 100%;
        min-height: 420px;
        min-width: 0;
        width: 100%;
        overflow: hidden;
        background: var(--background);
    }

    .workspace-host {
        height: 100%;
        min-height: 0;
        width: 100%;
    }

    .workspace-host > div {
        height: 100%;
        width: 100%;
    }

    :global(.workspace-host svg[display='none']),
    :global(.workspace-host svg[display='none']) {
        display: none !important;
    }

    :global(.blocklyToolbox) {
        z-index: 20 !important;
    }
</style>
