import { ExtensionRegistry } from "../../../src/features/extensions/backend/registry";
import { CatalogExtension } from "../../../src/features/extensions/manifest";
import { Extension } from "../../../src/features/extensions/sdk";
import type {default as Blockly} from "blockly";

const validExtension = {
    contributes: {
        blocks: [],
        toolbox: {} as Blockly.utils.toolbox.ToolboxItemInfo,
        generator: {}
    },
    manifest: {
        manifestVersion: 1,
        id: 'test-extension',
        name: 'Test Extension',
        version: '1.0.0',
        license: 'MIT',
        entry: 'index.ts',
        contributions: {
            blocks: false,
            toolbox: false,
            generators: []
        }
    },
    origin: 'builtin',
    rootPath: '/path/to/extension',
    activate() {},
    deactivate() {},
    manifestPath: '/path/to/extension/manifest.json'
} satisfies Extension & CatalogExtension;

describe('extension registry', () => {
    it('registers valid extensions into the catalog', () => {
        const registry = new ExtensionRegistry();
        const spied = jest.spyOn((registry as unknown as { extensions: Map<string, Extension & CatalogExtension> }).extensions, 'set');
        expect(spied).not.toHaveBeenCalled();
        registry.register(validExtension);
        expect(spied).toHaveBeenCalledWith(validExtension.manifest.id, validExtension);
        expect(spied).toHaveBeenCalledTimes(1);
    })
    it('throws extension errors for extensions already registered', () => {
        const registry = new ExtensionRegistry();
        const spied = jest.spyOn((registry as unknown as { extensions: Map<string, Extension & CatalogExtension> }).extensions, 'set');
        registry.register(validExtension);
        expect(spied).toHaveBeenCalledTimes(1);
        expect(() => registry.register(validExtension)).toThrow(`Duplicate extension id: ${validExtension.manifest.id}`);
        expect(spied).toHaveBeenCalledTimes(1);
        
    })
    it('checks if an extension is registered by ID', () => {
        const registry = new ExtensionRegistry();
        expect(registry.hasId(validExtension.manifest.id)).toBe(false);
        registry.register(validExtension);
        expect(registry.hasId(validExtension.manifest.id)).toBe(true);
    })
    it('returns registered extension by ID', () => {
        const registry = new ExtensionRegistry();
        registry.register(validExtension);
        expect(registry.getById(validExtension.manifest.id)).toEqual(validExtension);
    })
    it('returns undefined for non-existing extension ID', () => {
        const registry = new ExtensionRegistry();
        expect(registry.getById('non-existing-id')).toBeUndefined();
    })
    it('lists registered extensions', () => {
        const registry = new ExtensionRegistry();
        registry.register(validExtension);
        expect(registry.list()).toEqual([validExtension]);
    })
    it('returns an empty list when no extensions are registered', () => {
        const registry = new ExtensionRegistry();
        expect(registry.list()).toEqual([]);
    })
    it('clears all registered extensions', () => {
        const registry = new ExtensionRegistry();
        registry.register(validExtension);
        expect(registry.list()).toEqual([validExtension]);
        registry.clear();
        expect(registry.list()).toEqual([]);
    })
})