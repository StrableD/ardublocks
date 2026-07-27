<script lang="ts">
import { cpp } from '@codemirror/lang-cpp';
import CodeMirror from 'svelte-codemirror-editor';

interface CodeEditorProps {
    language: string;
    theme: string;
    code: string;
}
let { code = $bindable(), language, theme }: CodeEditorProps = $props();
</script>

<CodeMirror bind:value={code} lang={cpp()} readonly=true lineWrapping=true foldGutter=false class="h-full w-full" />