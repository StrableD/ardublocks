import * as Blockly from 'blockly/core';

jest.mock('@/platform/frontend/blocks/blocks', () => ({
    defineBlocks: jest.fn()
}));

jest.mock('@/platform/frontend/blocks/toolbox', () => ({
    registerToolbox: jest.fn()
}));

import { defineBlocks } from '@/platform/frontend/blocks/blocks';
import { registerToolbox } from '@/platform/frontend/blocks/toolbox';
import { ExtensionFrontendState } from '@/features/extensions/frontend/state';
import { attachDefineBlocksToActivate, resolveFrontendExtensionModule } from '@/features/extensions/frontend/builtinBootstrap';

const mockedDefineBlocks = defineBlocks as jest.MockedFunction<typeof defineBlocks>;
const mockedRegisterToolbox = registerToolbox as jest.MockedFunction<typeof registerToolbox>;

describe('resolveFrontendExtensionModule', () => {
    it('prefers named exports when loading a blob module', () => {
        const importedModule = {
            blocks: { sample: true },
            toolbox: { kind: 'toolbox' },
            generator: { foo: 'bar' },
            activate: () => undefined
        };

        expect(resolveFrontendExtensionModule(importedModule)).toBe(importedModule);
    });

    it('falls back to a default export when present', () => {
        const defaultModule = {
            blocks: { sample: true },
            toolbox: { kind: 'toolbox' }
        };

        expect(resolveFrontendExtensionModule({ default: defaultModule })).toBe(defaultModule);
    });

    it('returns an empty module for non-object imports', () => {
        expect(resolveFrontendExtensionModule(null)).toEqual({});
        expect(resolveFrontendExtensionModule('')).toEqual({});
    });
});

describe('attachDefineBlocksToActivate', () => {
    beforeEach(() => {
        mockedDefineBlocks.mockClear();
        mockedRegisterToolbox.mockClear();
        ExtensionFrontendState.getInstance().setActiveLanguage('custom-language');
    });

    it('runs the original activate hook before defineBlocks', async () => {
        const events: string[] = [];
        const workspace = { id: 'workspace' } as any;
        const module = attachDefineBlocksToActivate({
            activate: async receivedWorkspace => {
                expect(receivedWorkspace).toBe(workspace);
                events.push('original');
            }
        });

        await module.activate?.call(module, workspace);

        expect(events).toEqual(['original']);
        expect(mockedDefineBlocks).toHaveBeenCalledWith('custom-language');
        expect(mockedRegisterToolbox).toHaveBeenCalledWith(workspace, 'custom-language');
    });

    it('creates a default activate hook when none is provided', async () => {
        const workspace = { id: 'workspace' } as any;
        const module = attachDefineBlocksToActivate({});

        await module.activate?.call(module, workspace);

        expect(mockedDefineBlocks).toHaveBeenCalledWith('custom-language');
        expect(mockedRegisterToolbox).toHaveBeenCalledWith(workspace, 'custom-language');
    });
});