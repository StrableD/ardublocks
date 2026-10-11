<script lang="ts">
    import { addListener } from '$lib/api/clients';

    let code = $state('');

    const updateCode = async (newCode: string) => {
        code = newCode;
    };

    addListener(updateCode);
</script>

<div>
    <textarea disabled>{code}</textarea>
</div>

<style>
    textarea {
        height: 100%;
        min-width: 250px;
    }
</style>
