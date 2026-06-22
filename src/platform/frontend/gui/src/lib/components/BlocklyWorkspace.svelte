<script lang="ts">
    import { onMount } from 'svelte';
    import * as Blockly from 'blockly/core';
	import Prompt from '$lib/components/Prompt.svelte';
    import UnsupportedBrowserWarning from '$lib/components/UnsupportedBrowserWarning.svelte';
    import { settings } from '$lib/settings.svelte';
    import { workspaceNode } from '$lib/stores/workspaceStore';
    import { get } from 'svelte/store';

    interface WorkspaceProps {

        language: string;
        theme: string;
        onUpdatedCode: (codeString: string) => void;
    }
    let data: WorkspaceProps = $props();

    let workspaceHost: HTMLDivElement | undefined;
	let resizeObserver: ResizeObserver | undefined;
    let mounted = false;

    let prompt: Prompt | undefined;

    let usbSupported = $state<boolean | undefined>(undefined);

    onMount(() => {
        if (!workspaceHost) {
            return;
        }

        usbSupported = 'usb' in navigator;
        console.log('USB Supported:', usbSupported);

        const blocklyDiv = get(workspaceNode);

        if (blocklyDiv) {
            workspaceHost.appendChild(blocklyDiv);
            setTimeout(() => window.dispatchEvent(new Event('resize')), 0); 
        }

        const resizeWorkspace = () => {
            const mainWorkspace = Blockly.getMainWorkspace();
            if (mainWorkspace instanceof Blockly.WorkspaceSvg) {
                Blockly.svgResize(mainWorkspace);
            }
        };

        resizeObserver = new ResizeObserver(() => {
            resizeWorkspace();
        });

        resizeObserver.observe(workspaceHost);

        mounted = true;

        const initializeBlockly = async () => {
            const { BlockGui } = await import('@/platform/frontend/blockGui');
            if (!mounted || !workspaceHost) {
                return;
            }
            await BlockGui.init();
            resizeWorkspace();
        };

        void initializeBlockly();

        return () => {
            mounted = false;
            resizeObserver?.disconnect();

            if (blocklyDiv && workspaceHost?.contains(blocklyDiv)) {
                workspaceHost.removeChild(blocklyDiv);
            }
        };
    });

    $effect(() => {
        const activeTheme = data.theme;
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

<Prompt bind:this={prompt} />

{#if usbSupported === false && settings.value.hideUnsupportedBrowserWarning !== true}
    <UnsupportedBrowserWarning onUnderstood={() => {
        settings.value.hideUnsupportedBrowserWarning = true;
    }} />
{/if}

<div class="workspace-shell p-2">
    <div class="workspace-host border" bind:this={workspaceHost}></div>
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
