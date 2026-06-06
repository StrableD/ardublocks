<script lang="ts">
    import { Button } from '$lib/components/ui/button/index.js';

    interface CodeButtonsProps {
        onCompile: () => void;
        onRun: () => void;
    }
    let data: CodeButtonsProps = $props();
</script>

<div class="flex gap-2">
    <Button onclick={data.onCompile}>Compile</Button>
    <Button onclick={data.onRun}>Run</Button>
</div>