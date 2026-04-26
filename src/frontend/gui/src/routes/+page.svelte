<script lang="ts">
	import BlocklyWorkspace from '$lib/components/BlocklyWorkspace.svelte';
	import { Button } from '$lib/components/ui/button/index.js';
</script>

<main class="mx-auto flex w-full max-w-7xl flex-col gap-4 p-4 md:p-6">
	<header class="flex items-center justify-between gap-3">
		<div>
			<h1 class="text-xl font-semibold">ArduBlocks Svelte Playground</h1>
			<p class="text-sm text-muted-foreground">Minimal setup: shadcn-svelte + Blockly workspace</p>
		</div>
		<Button variant="outline">shadcn Button</Button>
	</header>

	<BlocklyWorkspace />
</main>
