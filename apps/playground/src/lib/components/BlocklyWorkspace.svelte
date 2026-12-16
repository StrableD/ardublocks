<script lang="ts">
import { lightTheme } from '@ardublocks/ui/theme';
import * as Blockly from 'blockly';
import { onMount } from 'svelte';
import { init, installExtension, listExtensions } from '#lib/api/clients.js';

let workspaceHost: HTMLDivElement | undefined;

onMount(async () => {
    if (!workspaceHost) {
        return;
    }

    const workspace = Blockly.inject(workspaceHost, {
        toolbox: {
            kind: 'categoryToolbox',
            contents: []
        },
        renderer: 'zelos',
        theme: lightTheme,
        sounds: false
    });
    await init(workspace);
    await listExtensions();
    await installExtension('events');
});

const props: Record<string, unknown> = $props();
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

    :global(.workspace-host svg[display='none']) {
        display: none !important;
    }

    :global(.blocklyToolbox) {
        z-index: 20 !important;
    }
</style>
