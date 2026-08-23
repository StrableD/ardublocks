import { defineWorkspace } from 'vitest/config';

export default defineWorkspace([
    'packages/*/vitest.config.ts',
    {
        test: {
            name: 'integration',
            environment: 'jsdom',
            include: ['tests/integration/**/*.test.ts']
        }
    }
]);
