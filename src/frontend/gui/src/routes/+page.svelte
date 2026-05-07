<script lang="ts">
    import * as Resizable from '$lib/components/ui/resizable/index.js';
    import { Button } from '$lib/components/ui/button/index.js';

    import BlocklyWorkspace from '$lib/components/BlocklyWorkspace.svelte';
	import CodeEditor from '$lib/components/CodeEditor.svelte';

    let codeString = $state('');

    function handleUpdatedCode(updatedCodeString: string) {
        console.log('Updated code string:', updatedCodeString);
        codeString = updatedCodeString;
    }
</script>

<main class="mx-auto flex min-h-[100dvh] w-full  flex-col gap-4 p-4">
    <header class="flex items-center justify-between gap-3">
        <div>
            <h1 class="text-xl font-semibold">ArduBlocks</h1>
        </div>
        <Button variant="outline">shadcn Button</Button>
    </header>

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
                <Resizable.Pane defaultSize={40}>
                    <div class="flex h-full items-center justify-center p-6">
                        <span class="font-semibold">Three</span>
                    </div>
                </Resizable.Pane>
            </Resizable.PaneGroup>
        </Resizable.Pane>
    </Resizable.PaneGroup>
</main>
