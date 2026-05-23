describe('FrontendExtensionRuntime', () => {
    it('filters out stock Blockly block definitions on first access', () => {
        jest.isolateModules(() => {
            // eslint-disable-next-line @typescript-eslint/no-var-requires
            const { FrontendExtensionRuntime } = require('@/features/extensions/frontend/FrontendExtensionRuntime');

            const runtime = FrontendExtensionRuntime.getInstance();
            runtime.registerExtension({
                manifest: {
                    manifestVersion: 1,
                    id: 'ext.sample',
                    name: 'Sample Extension',
                    version: '1.0.0',
                    license: 'MIT',
                    blocks: [],
                    programmingLanguages: [{ name: 'arduino', codeGenerator: 'arduino' }]
                },
                contribution: {
                    blockDefinitions: {
                        controls_repeat_ext: { type: 'controls_repeat_ext', message0: 'repeat %1 times' } as any,
                        sample_extension_block: { type: 'sample_extension_block', message0: 'sample' } as any
                    }
                }
            } as any);

            const definitions = runtime.getBlockDefinitions('arduino');

            expect(definitions.controls_repeat_ext).toBeUndefined();
            expect(definitions.sample_extension_block).toBeDefined();
        });
    });
});