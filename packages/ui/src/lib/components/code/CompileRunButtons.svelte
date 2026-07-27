<script lang="ts">
    import { Button } from '$lib/components/ui/button/index.js';
    import * as m from '$lib/paraglide/messages.js';

    /**
     * Props for the CompileRunButtons component.
     */
    interface CodeButtonsProps {
        /** Callback executed when the compile button is clicked. */
        onCompile: () => void;
        /** Callback executed when the run button is clicked. */
        onRun: () => void;
    }
    let data: CodeButtonsProps = $props();
</script>

<div class="flex gap-2">
    <Button onclick={data.onCompile}>{m['code.compile']()}</Button>
    <Button onclick={data.onRun}>{m['code.run']()}</Button>
</div>