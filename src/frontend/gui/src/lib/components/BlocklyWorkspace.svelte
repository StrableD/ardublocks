<script lang="ts">
    import { onMount } from 'svelte';
    import * as Blockly from 'blockly/core';

    interface WorkspaceProps {
        language: string;
        theme: string;
        onUpdatedCode: (codeString: string) => void;
    }
    let data: WorkspaceProps = $props();

    let workspaceHost: HTMLDivElement | undefined;
	let resizeObserver: ResizeObserver | undefined;
    let mounted = false;

    onMount(() => {
        if (!workspaceHost) {
            return;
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
            const { BlockGui } = await import('@/frontend/blocks');
            if (!mounted || !workspaceHost) {
                return;
            }

            BlockGui.init(
                workspaceHost,
                code => {
                    data.onUpdatedCode(code);
                },
                {
                    language: data.language,
                    promptCallback: (message, defaultValue, callback) => {
                        const result = window.prompt(message, defaultValue);
                        callback(result === null ? null : result);
                    }
                }
            );

            resizeWorkspace();
        };

        void initializeBlockly();

        return () => {
            mounted = false;
            resizeObserver?.disconnect();
        };
    });
</script>

<div class="workspace-shell">
    <div class="workspace-host" bind:this={workspaceHost}></div>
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
</style>
