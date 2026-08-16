import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.{test,spec}.?(c|m)[jt]s?(x)'],
    exclude: ['dist', 'node_modules'],
    setupFiles: ['./tests/setup/jest.ts'],
    alias: {
      '@exodus/bytes': '/tests/mocks/exodusBytesMock.js',
      'parse5': '/tests/mocks/parse5Mock.js',
      '@asamuzakjp/css-color': '/tests/mocks/exodusBytesMock.js',
      '@src': '/src',
      '@': '/src',
      '@tests': '/tests'
    }
  },
  resolve: {
    alias: {
      '@exodus/bytes': '/tests/mocks/exodusBytesMock.js',
      'parse5': '/tests/mocks/parse5Mock.js',
      '@asamuzakjp/css-color': '/tests/mocks/exodusBytesMock.js',
      '@src': '/src',
      '@': '/src',
      '@tests': '/tests'
    }
  }
});
