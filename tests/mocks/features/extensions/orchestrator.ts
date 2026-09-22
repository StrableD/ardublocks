export const mockDiscoverAll = vi.fn();
export const mockScreenEntry = vi.fn();
export const mockLoadExtension = vi.fn();

export function resetOrchestratorMocks(): void {
    mockDiscoverAll.mockReset();
    mockScreenEntry.mockReset();
    mockLoadExtension.mockReset();
}

vi.mock('@src/features/extensions/backend/discovery', () => ({
    ExtensionDiscoveryService: vi.fn().mockImplementation(function(this: any) {
        this.discoverAll = mockDiscoverAll;
    })
}));

vi.mock('@src/features/extensions/backend/screening', () => ({
    ExtensionScreeningService: vi.fn().mockImplementation(function(this: any) {
        this.screenEntry = mockScreenEntry;
    })
}));

vi.mock('@src/features/extensions/backend/loader', () => ({
    loadExtension: (...args: any[]) => mockLoadExtension(...args)
}));
