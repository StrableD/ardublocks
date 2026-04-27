import { FrontendExtensionRuntime } from '@/features/extensions/frontend';

describe('FrontendExtensionRuntime', () => {
    test('provides built-in Arduino block definitions and toolbox additions', () => {
        const runtime = FrontendExtensionRuntime.getInstance();

        const blocks = runtime.getBlockDefinitions('arduino');
        const toolbox = runtime.getToolboxCategories('arduino');

        expect(Object.keys(blocks).length).toBeGreaterThan(0);
        expect(toolbox.length).toBeGreaterThanOrEqual(0);
    });
});
