// Browser-safe stub controller. In desktop/Electron, replace with a real implementation.
export type BoardInfo = { port?: string; matching: { name: string; fqbn: string }[] };
export type SelectedBoard = { fqbn: string };
export type SelectedPort = { address: string };

export default class LinkController {
    private ready = false;

    async init(): Promise<void> {
        // In browser builds, link is unavailable; remain not ready.
        this.ready = false;
    }

    isReady(): boolean {
        return this.ready;
    }

    async listBoards(): Promise<BoardInfo[]> {
        throw new Error('Link not available in browser build');
    }

    async compile(_code: string, _board: SelectedBoard): Promise<string> {
        throw new Error('Compile not available in browser build');
    }

    async upload(_buildPath: string, _board: SelectedBoard & SelectedPort): Promise<void> {
        throw new Error('Upload not available in browser build');
    }
}
