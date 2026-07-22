<script lang="ts">
    import { onMount } from 'svelte';
    import * as Blockly from 'blockly/core';
    import { mode } from 'mode-watcher';

    interface WorkspaceProps {
        blocklyDiv?: HTMLDivElement; 
    }
    
    let { blocklyDiv = $bindable() }: WorkspaceProps = $props();

    let resizeObserver: ResizeObserver | undefined;
    let mounted = false;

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
            import('@/platform/frontend/blockGui/theme').then(({ lightTheme, darkTheme }) => {
                const mainWorkspace = Blockly.getMainWorkspace();
                if (mainWorkspace instanceof Blockly.WorkspaceSvg) {
                    mainWorkspace.setTheme(activeTheme === 'dark' ? darkTheme : lightTheme);
                }
            });
        }
    });
</script>

<div class="workspace-shell">
    <div class="workspace-host" bind:this={blocklyDiv}></div>
</div>

<style>
    .workspace-shell {
        height: 100%;
        min-height: 420px;
        width: 100%;
        overflow: hidden;
        background: var(--background);
    }

    .workspace-host {
        height: 100%;
        width: 100%;
    }

    :global(.workspace-host svg[display="none"]),
    :global(.workspace-host svg[display="none"]) {
        display: none !important;
    }

    :global(.blocklyToolbox) {
        z-index: 20 !important;
    }
</style>
