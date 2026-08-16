<script lang="ts">
    import { onMount } from 'svelte';
    import * as Blockly from 'blockly/core';
    import { mode } from 'mode-watcher';
    import { Puzzle } from '@lucide/svelte';
    import * as m from '$lib/paraglide/messages.js';
    import ExtensionsModal from '$lib/components/extensions/ExtensionsModal.svelte';

    /**
     * Props for the BlocklyWorkspace component.
     */
    interface WorkspaceProps {
        /**
         * Optional reference to the underlying HTMLDivElement hosting the Blockly workspace.
         */
        blocklyDiv?: HTMLDivElement; 
    }
    
    let { blocklyDiv = $bindable() }: WorkspaceProps = $props();

    let resizeObserver: ResizeObserver | undefined;
    let mounted = false;
    let extensionsOpen = $state(false);

    onMount(() => {
        if (!blocklyDiv) return;

        const resizeWorkspace = () => {
            const mainWorkspace = Blockly.getMainWorkspace();
            if (mainWorkspace instanceof Blockly.WorkspaceSvg) {
                Blockly.svgResize(mainWorkspace);
            }
        };

        resizeObserver = new ResizeObserver(() => {
            resizeWorkspace();
        });

        resizeObserver.observe(blocklyDiv);
        mounted = true;

        return () => {
            mounted = false;
            resizeObserver?.disconnect();
        };
    });

    $effect(() => {
        const activeTheme = mode.current ?? 'dark';
        if (mounted) {
            import('$lib/controller/theme').then(({ lightTheme, darkTheme }) => {
                const mainWorkspace = Blockly.getMainWorkspace();
                if (mainWorkspace instanceof Blockly.WorkspaceSvg) {
                    mainWorkspace.setTheme(activeTheme === 'dark' ? darkTheme : lightTheme);
                }
            });
        }
    });
</script>

<div class="workspace-shell relative h-full w-full min-h-[420px] overflow-hidden bg-background">
    <div class="workspace-host h-full w-full" bind:this={blocklyDiv}></div>
    <button
        onclick={() => (extensionsOpen = true)}
        title={m['extension.title']()}
        class="absolute bottom-3 left-3 z-30 flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-foreground transition-opacity hover:opacity-80 cursor-pointer"
    >
        <Puzzle class="h-5 w-5 shrink-0" />
        <span class="truncate">{m['extension.title']()}</span>
    </button>
</div>

<ExtensionsModal bind:open={extensionsOpen} />

<style>
    :global(.workspace-host svg[display="none"]),
    :global(.workspace-host svg[display="none"]) {
        display: none !important;
    }

    :global(.blocklyToolbox) {
        z-index: 20 !important;
        width: 165px !important;
        min-width: 165px !important;
    }
    :global(.blocklyFlyout) {
        left: 0px !important;
    }
</style>
