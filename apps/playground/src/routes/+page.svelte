<script>
    import BlocklyWorkspace from '$lib/components/BlocklyWorkspace.svelte';
    import CodeBlock from '$lib/components/CodeBlock.svelte';
    import ExtensionList from '$lib/components/ExtensionList.svelte';
</script>

<main>
    <BlocklyWorkspace --background="linen"></BlocklyWorkspace>
    <ExtensionList></ExtensionList>
    <CodeBlock></CodeBlock>
</main>

<style>
    main {
        display: flex;
        flex-direction: row;
        height: 98vh;
        min-height: 98vh;
        width: 100%;
        overflow: hidden;
    }

    main > :global(.workspace-shell) {
        flex: 1 1 auto;
        min-width: 0;
    }
</style>
