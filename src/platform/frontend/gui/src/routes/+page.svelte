<script lang="ts">
    import { Settings } from '@lucide/svelte';

    import * as Resizable from '$lib/components/ui/resizable/index.js';
    import { Button } from '$lib/components/ui/button/index.js';

    import BlocklyWorkspace from '$lib/components/BlocklyWorkspace.svelte';
	import CodeEditor from '$lib/components/CodeEditor.svelte';
    import SerialConsole from '$lib/components/SerialConsole.svelte';
    import SettingsSheet from '$lib/components/settings/SettingsSheet.svelte';
    import { onMount } from 'svelte';
    import type { BlockGui } from '@/platform/frontend/blockGui';

    let gui = $state<BlockGui | undefined>(undefined);
    let codeString = $state('');
    let serialLog = $state<string[]>([]);
    let settingsOpen = $state(false);

    onMount(() => {
        var unsubscribe: () => void;

        async function initializeBlockGui() {
            const { BlockGui } = await import('@/platform/frontend/blockGui');
            const gui = await BlockGui.init();

            unsubscribe = gui.onCodeChanged(newCode => {
                codeString = newCode;
            });
        }

        initializeBlockGui();

        return () => {
            unsubscribe();
        };
    });

    function handleUpdatedCode(updatedCodeString: string) {
        console.log('Updated code string:', updatedCodeString);
        codeString = updatedCodeString;
    }

    function sendSerialData(data: string) {
        console.log('Serial send:', data);
    }
</script>

<main class="mx-auto flex min-h-[100dvh] w-full  flex-col gap-4 p-4">
    <header class="flex items-center justify-between gap-3">
        <div>
            <h1 class="text-xl font-semibold">ArduBlocks</h1>
        </div>
        <Button variant="outline" size="icon-lg" onclick={() => (settingsOpen = true)}>
            <Settings />
        </Button>
    </header>

    <SettingsSheet bind:open={settingsOpen} />

    <Resizable.PaneGroup direction="horizontal" class="flex-1 min-h-0 border">
        <Resizable.Pane defaultSize={75} class="min-h-0">
            <div class="flex h-full min-h-0 w-full items-center justify-center">
                <BlocklyWorkspace language="arduino" theme="dark" onUpdatedCode={handleUpdatedCode} />
            </div>
        </Resizable.Pane>
        <Resizable.Handle />
        <Resizable.Pane defaultSize={25}>
            <Resizable.PaneGroup direction="vertical">
                <Resizable.Pane defaultSize={60}>
                    <div class="flex h-full min-h-0 w-full items-center justify-center p-2">
                        <CodeEditor language="cpp" theme="dark" code={codeString} />
                    </div>
                </Resizable.Pane>
                <Resizable.Handle />
                <Resizable.Pane defaultSize={40} class="min-h-0">
                    <div class="flex h-full min-h-0 w-full p-2">
                        <SerialConsole
                            class="h-full min-h-0 w-full"
                            bind:log={serialLog}
                            isSerialAvailable={false}
                            sendSerialData={sendSerialData}
                        />
                    </div>
                </Resizable.Pane>
            </Resizable.PaneGroup>
        </Resizable.Pane>
    </Resizable.PaneGroup>
</main>
