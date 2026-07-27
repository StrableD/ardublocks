<script lang="ts">
    import CodeMirror from "svelte-codemirror-editor";
    import { cpp } from "@codemirror/lang-cpp";
    import { oneDark } from "@codemirror/theme-one-dark";
    import { mode } from 'mode-watcher';

    /**
     * Props for the CodeEditor component.
     */
    interface CodeEditorProps {
        /** The programming language of the code (e.g. 'cpp'). */
		language: string;
        /** The code string to display in the editor. */
		code: string;
	}
	let { code = $bindable(), language}: CodeEditorProps = $props();

</script>

<div class="editor-wrapper flex h-full w-full min-h-0 flex-1 flex-col overflow-hidden border">
<CodeMirror bind:value={code} lang={cpp()} readonly={true} lineWrapping={true} foldGutter={false} class="h-full w-full" theme={mode.current !== 'dark' ? undefined: oneDark} />
</div>

<style>
    /* Zwingt den CodeMirror-Wrapper und den Editor, die Höhe einzunehmen */
    :global(.editor-wrapper > div),
    :global(.editor-wrapper .cm-editor) {
        height: 100% !important;
        flex: 1;
        display: flex;
        flex-direction: column;
        min-height: 0;
    }

    /* Der Scroll-Bereich bekommt den restlichen Platz */
    :global(.editor-wrapper .cm-scroller) {
        flex: 1;
        overflow: auto;
    }
</style>