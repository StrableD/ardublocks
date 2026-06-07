<script lang="ts">
    import * as Resizable from '$lib/components/ui/resizable/index.js';

    import BlocklyWorkspace from '$lib/components/BlocklyWorkspace.svelte';
    import CompileRunButtons from '$lib/components/code/CompileRunButtons.svelte';
    import CodeEditor from '$lib/components/code/CodeEditor.svelte';
    import SerialConsole from '$lib/components/SerialConsole.svelte';
    import { onMount } from 'svelte';
    import type { BlockGui } from '@/platform/frontend/blockGui';
    import * as Card from '$lib/components/ui/card/index.js';

    let gui = $state<BlockGui | undefined>(undefined);
    let codeString = $state('');
    let serialLog = $state<string[]>([]);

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
        gui?.arduinoSendSerial(data);
    }
    function updateBaudRate(baudRate: number) {
        console.log('Update baud rate:', baudRate);
    }
    function handleCompile() {
        console.log('Compile clicked');
    }
    function handleRun() {
        console.log('Run clicked');
    }
</script>

<main class="mx-auto flex h-full w-full flex-col">
    <Resizable.PaneGroup direction="horizontal" class="flex-1 min-h-0 border">
        <Resizable.Pane defaultSize={75} class="min-h-0">
            <div class="flex h-full min-h-0 w-full items-center justify-center">
                <BlocklyWorkspace language="arduino" theme="dark" onUpdatedCode={handleUpdatedCode} />
            </div>
        </Resizable.Pane>
        <Resizable.Handle />
        <Resizable.Pane defaultSize={25}>
            <Resizable.PaneGroup direction="vertical">
                <Resizable.Pane defaultSize={60} class="min-h-0">
                    <div class="flex min-h-0 w-full justify-center p-2">
                        <Card.Root class="flex min-h-0 w-full">
                            <Card.Header>
                                <CompileRunButtons onCompile={handleCompile} onRun={handleRun} />
                            </Card.Header>
                            <Card.Content class="flex min-h-0 w-full">
                                <CodeEditor language="cpp" theme="dark" code={codeString} />
                            </Card.Content>
                        </Card.Root>
                    </div>
                </Resizable.Pane>
                <Resizable.Handle />
                <Resizable.Pane defaultSize={40} class="min-h-0">
                    <div class="flex h-full min-h-0 w-full p-2">
                        <SerialConsole class="h-full min-h-0 w-full" bind:log={serialLog} isSerialAvailable={false} {sendSerialData} onUpdateBaudRate={updateBaudRate} />
                    </div>
                </Resizable.Pane>
            </Resizable.PaneGroup>
        </Resizable.Pane>
    </Resizable.PaneGroup>
</main>
