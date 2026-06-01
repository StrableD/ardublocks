export const mockDiscoverAll = jest.fn();
export const mockScreenEntry = jest.fn();
export const mockLoadExtension = jest.fn();

export function resetOrchestratorMocks(): void {
    mockDiscoverAll.mockReset();
    mockScreenEntry.mockReset();
    mockLoadExtension.mockReset();
}

jest.mock('@src/features/extensions/backend/discovery', () => ({
    ExtensionDiscoveryService: jest.fn().mockImplementation(() => ({
        discoverAll: mockDiscoverAll
    }))
}));

jest.mock('@src/features/extensions/backend/screening', () => ({
    ExtensionScreeningService: jest.fn().mockImplementation(() => ({
        screenEntry: mockScreenEntry
    }))
}));

jest.mock('@src/features/extensions/backend/loader', () => ({
    loadExtension: (...args: any[]) => mockLoadExtension(...args)
}));
