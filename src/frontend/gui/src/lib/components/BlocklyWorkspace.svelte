<script lang="ts">
	import { onMount } from 'svelte';
	import * as Blockly from 'blockly/core';

	let workspaceHost: HTMLDivElement | undefined;
	let codeElement: HTMLPreElement | undefined;

	onMount(async () => {
		if (!workspaceHost || !codeElement) {
			return;
		}

		const { BlockGui } = await import('@/frontend/blocks');

		BlockGui.init(workspaceHost, codeElement, {
			language: 'arduino',
			promptCallback: (message, defaultValue, callback) => {
				const result = window.prompt(message, defaultValue);
				callback(result === null ? null : result);
			}
		});

		const resizeWorkspace = () => {
			const mainWorkspace = Blockly.getMainWorkspace();
			if (mainWorkspace) {
				Blockly.svgResize(mainWorkspace);
			}
		};

		window.addEventListener('resize', resizeWorkspace);
		resizeWorkspace();

		return () => {
			window.removeEventListener('resize', resizeWorkspace);
		};
	});
</script>

<div class="workspace-shell">
	<div class="workspace-host" bind:this={workspaceHost}></div>
</div>

<section class="code-shell">
	<h2>Generated Code</h2>
	<pre class="code-output" bind:this={codeElement}></pre>
</section>

<style>
	.workspace-shell {
		height: 70vh;
		min-height: 420px;
		width: 100%;
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		overflow: hidden;
		background: var(--background);
	}

	.workspace-host {
		height: 100%;
		width: 100%;
	}

	.code-shell {
		margin-top: 1rem;
		display: grid;
		gap: 0.5rem;
	}

	.code-shell h2 {
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--muted-foreground);
	}

	.code-output {
		max-height: 220px;
		overflow: auto;
		white-space: pre;
		padding: 0.75rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: color-mix(in oklch, var(--background), black 3%);
		font-size: 0.8rem;
	}
</style>
