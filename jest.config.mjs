import { pathsToModuleNameMapper } from 'ts-jest';
import tsconfig from './tsconfig.tests.json' with { type: 'json' };

const { compilerOptions } = tsconfig;

const config = {
    testEnvironment: 'node',
    roots: ['<rootDir>/src', '<rootDir>/tests'],
    moduleNameMapper: {
        ...pathsToModuleNameMapper(compilerOptions.paths, {
            prefix: '<rootDir>/'
        }),
        '^.+\\.(css|less|scss|sass)$': '<rootDir>/tests/mocks/styleMock.ts'
    },
    testPathIgnorePatterns: ['<rootDir>/dist/', '<rootDir>/node_modules/'],
    transform: {
        '^.+\\.tsx?$': [
            'ts-jest',
            {
                useESM: true,
                tsconfig: '<rootDir>/tests/tsconfig.json'
            }
        ]
    }
};

export default config;
