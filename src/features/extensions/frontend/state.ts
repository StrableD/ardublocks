import type { FrontendExtensionContribution } from './types';

/**
 * Mutable frontend extension state for the active language.
 */
export class ExtensionFrontendState {
    private static instance: ExtensionFrontendState | null = null;

    private activeLanguage = 'arduino';
    private contribution: FrontendExtensionContribution = {};

    private constructor() {}

    /** Returns the singleton state holder. */
    static getInstance(): ExtensionFrontendState {
        if (!ExtensionFrontendState.instance) {
            ExtensionFrontendState.instance = new ExtensionFrontendState();
        }
        return ExtensionFrontendState.instance;
    }

    setActiveLanguage(language: string): void {
        this.activeLanguage = language;
    }

    getActiveLanguage(): string {
        return this.activeLanguage;
    }

    setContribution(contribution: FrontendExtensionContribution): void {
        this.contribution = contribution;
    }

    getContribution(): FrontendExtensionContribution {
        return this.contribution;
    }
}