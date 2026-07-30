<script lang="ts">
    import { Button } from '$lib/components/ui/button/index.js';
    import * as m from '$lib/paraglide/messages.js';

    interface CodeButtonsProps {
        onCompile: () => void;
        onRun: () => void;
    }
    let data: CodeButtonsProps = $props();
</script>

<div class="flex gap-2">
    <Button onclick={data.onCompile}>{m['code.compile']()}</Button>
    <Button onclick={data.onRun}>{m['code.run']()}</Button>
</div>