import { createDefaultEsmPreset, pathsToModuleNameMapper } from 'ts-jest';
import { compilerOptions } from './tsconfig.json';
import type { Config } from 'jest';

const tsJestTransformCfg = createDefaultEsmPreset().transform;

const config: Config = {
    testEnvironment: 'node',
    roots: ['<rootDir>'],
    moduleNameMapper: pathsToModuleNameMapper(compilerOptions.paths, {
        prefix: '<rootDir>/'
    }),
    transform: {
        ...tsJestTransformCfg
    }
};

export default config;
