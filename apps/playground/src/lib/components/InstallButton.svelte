<script module>
    const InstallStates = {
        INSTALLED: 0,
        UNINSTALLED: 1
    };
</script>

<script lang="ts">
    import { installExtension, uninstallExtension } from '$lib/api/clients';

    const { extension } = $props();

    let installState = $state(InstallStates.UNINSTALLED);
    const install = async () => {
        await installExtension(extension.manifest.id);
        installState = InstallStates.INSTALLED;
    };

    const uninstall = async () => {
        await uninstallExtension(extension.manifest.id);
        installState = InstallStates.UNINSTALLED;
    };

    const getMethod = () => {
        if (installState === InstallStates.UNINSTALLED) {
            return install;
        } else {
            return uninstall;
        }
    };

    const getMessage = () => {
        if (installState === InstallStates.UNINSTALLED) {
            return 'Install';
        } else {
            return 'Uninstall';
        }
    };
</script>

<button onclick={getMethod()}> {getMessage()} </button>

<style></style>
