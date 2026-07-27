<!--
  @component
  MainWorkspacePage
  
  Primary application view providing a resizable split layout with the visual Blockly canvas on the left,
  and the real-time C++ code editor and interactive serial monitor on the right.
-->
<script lang="ts">
    import * as Resizable from '$lib/components/ui/resizable/index.js';

    import BlocklyWorkspace from '$lib/components/BlocklyWorkspace.svelte';
    import Prompt from '$lib/components/Prompt.svelte';
    import CompileRunButtons from '$lib/components/code/CompileRunButtons.svelte';
    import CodeEditor from '$lib/components/code/CodeEditor.svelte';
    import SerialConsole from '$lib/components/SerialConsole.svelte';
    import UnsupportedBrowserWarning from '$lib/components/UnsupportedBrowserWarning.svelte';
    import { settings } from '$lib/settings.svelte';
    import { onMount } from 'svelte';
    import type { BlockGui } from '$lib/controller/BlockGui';
    import { selectedDevice, selectedPort } from '$lib/stores/projectStore.js';
    import * as Card from '$lib/components/ui/card/index.js';
    import type { Board, Port } from '@/features/arduino-cli/types';
    import * as m from '$lib/paraglide/messages.js';
    import { mode } from 'mode-watcher';

    let gui: BlockGui | undefined;
    let blocklyDiv = $state<HTMLDivElement | undefined>(undefined);
    let prompt: Prompt | undefined;

    let usbSupported = $state<boolean | undefined>(undefined);
    let codeString = $state('');
    let serialLog = $state<string[]>([]);
    let lastBuildPath = $state<string | undefined>(undefined);
    let isCompiling = $state(false);
    let isRunning = $state(false);

    /**
     * Initializes the Blockly workspace, attaches it to the DOM container, and binds code generation change listeners.
     */
    onMount(() => {
        let unsubscribe: (() => void) | undefined;

        async function initializeBlockGui() {
            const { BlockGui } = await import('$lib/controller/BlockGui');
            gui = await BlockGui.init();

            if (blocklyDiv) {
                gui.workspace.attach(blocklyDiv, mode.current ?? 'dark', prompt?.showPrompt);

                unsubscribe = gui.code.onCodeChanged(newCode => {
                    codeString = newCode;
                });
            }

            usbSupported = await gui.arduino.isSerialSupported();
        }

        void initializeBlockGui();

        return () => {
            unsubscribe?.();
            void gui?.workspace.detach();
        };
    });

    /**
     * Handles manual code editor updates and invalidates the cached compilation artifact.
     *
     * @param updatedCodeString - Updated code string.
     */
    function handleUpdatedCode(updatedCodeString: string) {
        console.log('Updated code string:', updatedCodeString);
        codeString = updatedCodeString;
        lastBuildPath = undefined;
    }

    /**
     * Transmits serial data to the connected target device.
     *
     * @param data - String data payload.
     */
    function sendSerialData(data: string) {
        gui?.arduino.sendSerial(data);
    }

    /**
     * Handles serial baud rate configuration updates.
     *
     * @param baudRate - New baud rate value.
     */
    function updateBaudRate(baudRate: number) {
        console.log('Update baud rate:', baudRate);
    }

    /**
     * Triggers compilation of the generated code for the currently selected board.
     */
    async function handleCompile() {
        if (!gui) return;
        if (!$selectedDevice) {
            alert(m['code.select_device_first']());
            return;
        }

        isCompiling = true;
        try {
            const board: Board = { fqbn: $selectedDevice.getFQBN() } as Board;
            lastBuildPath = await gui.arduino.compile(codeString, board);
        } catch (error) {
            console.error('Compile failed:', error);
            alert(m['code.compile_failed']({ error: String(error) }));
        } finally {
            isCompiling = false;
        }
    }

    /**
     * Compiles (if necessary) and uploads/flashes the binary code to the selected device and port.
     */
    async function handleRun() {
        if (!gui) return;
        if (!$selectedDevice) {
            alert(m['code.please_select_device']());
            return;
        }
        if (!$selectedPort) {
            alert(m['code.please_select_port']());
            return;
        }

        isRunning = true;
        try {
            if (!lastBuildPath) {
                isCompiling = true;
                try {
                    const board: Board = { fqbn: $selectedDevice.getFQBN() } as Board;
                    lastBuildPath = await gui.arduino.compile(codeString, board);
                } finally {
                    isCompiling = false;
                }
            }

            if (!lastBuildPath) {
                throw new Error('No build yet');
            }

            const boardWithPort: Board & Port = {
                fqbn: $selectedDevice.getFQBN(),
                port: $selectedPort
            } as Board & Port;

            await gui.arduino.upload(lastBuildPath, boardWithPort);
        } catch (error) {
            console.error('Run failed:', error);
            alert(m['code.run_failed']({ error: String(error) }));
        } finally {
            isRunning = false;
        }
    }
</script>


<main class="mx-auto flex h-full w-full flex-col">
    {#if usbSupported === false && settings.value.hideUnsupportedBrowserWarning !== true}
        <UnsupportedBrowserWarning
            onUnderstood={() => {
                settings.value.hideUnsupportedBrowserWarning = true;
            }}
        />
    {/if}
    <Prompt bind:this={prompt} />
    <Resizable.PaneGroup direction="horizontal" class="flex-1 min-h-0 border">
        <Resizable.Pane defaultSize={75} class="min-h-0">
            <div class="flex h-full min-h-0 w-full items-center justify-center">
                <BlocklyWorkspace bind:blocklyDiv />
            </div>
        </Resizable.Pane>
        <Resizable.Handle />
        <Resizable.Pane defaultSize={25}>
            <Resizable.PaneGroup direction="vertical">
                <Resizable.Pane defaultSize={60} class="min-h-0">
                    <div class="flex h-full min-h-0 w-full justify-center">
                        <Card.Root class="flex h-full min-h-0 w-full flex-col pt-4 pb-0 gap-0">
                            <Card.Header class="border-b">
                                <CompileRunButtons onCompile={handleCompile} onRun={handleRun} />
                            </Card.Header>
                            <Card.Content class="flex flex-1 min-h-0 p-3 w-full">
                                <CodeEditor language="cpp" code={codeString} />
                            </Card.Content>
                        </Card.Root>
                    </div>
                </Resizable.Pane>
                <Resizable.Handle />
                <Resizable.Pane defaultSize={40} class="min-h-0">
                    <div class="flex h-full min-h-0 w-full">
                        <SerialConsole class="h-full min-h-0 w-full" bind:log={serialLog} isSerialAvailable={false} {sendSerialData} onUpdateBaudRate={updateBaudRate} />
                    </div>
                </Resizable.Pane>
            </Resizable.PaneGroup>
        </Resizable.Pane>
    </Resizable.PaneGroup>
</main>
