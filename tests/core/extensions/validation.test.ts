import { ExtensionError } from '@/core/extensions/errors';
import { validateExtensionManifest, validateGeneratorKey } from '@/core/registry/validation';
import { CodeGenerator } from 'blockly';
import test from 'node:test';

const baseManifest = {
    manifestVersion: 1,
    id: 'test-extension',
    name: 'Test Extension',
    version: '1.0.0',
    license: 'MIT',
    blocks: [
        {
            type: 'test-block',
            supportedLanguages: ['arduino']
        }
    ],
    programmingLanguages: [
        {
            name: 'arduino',
            codeGenerator: 'arduino-generator'
        }
    ]
};

describe('Extension Validation', () => {
    test('Validate a correct extension manifest', () => {
        const manifest = baseManifest;
        expect(() => validateExtensionManifest(manifest)).not.toThrow();
    });

    test('Validate an extension manifest with missing properties', () => {
        const manifest = Object.fromEntries(Object.entries(baseManifest).filter(([key]) => key !== 'id'));
        expect(() => validateExtensionManifest(manifest)).toThrow(ExtensionError);
    });

    test('Validate an extension manifest with invalid programming language reference', () => {
        const manifest = {
            ...baseManifest,
            blocks: [
                {
                    type: 'test-block',
                    supportedLanguages: ['unknown-lang'] // Invalid language reference
                }
            ]
        };
        expect(() => validateExtensionManifest(manifest)).toThrow(ExtensionError);
    });

    test('Validate an extension manifest with invalid manifest version', () => {
        const manifest = {
            ...baseManifest,
            manifestVersion: 2 // Invalid version
        };
        expect(() => validateExtensionManifest(manifest)).toThrow(ExtensionError);
    });

    test('Validate an extension manifest with empty required fields', () => {
        const manifest = {
            ...baseManifest,
            id: '' // Empty id
        };
        expect(() => validateExtensionManifest(manifest)).toThrow(ExtensionError);
    });

    test('Validate an extension manifest with non-object manifest', () => {
        const manifest = 'not-an-object';
        expect(() => validateExtensionManifest(manifest)).toThrow(ExtensionError);
    });

    test('Validate an extension manifest with non-array programming languages', () => {
        const manifest = {
            ...baseManifest,
            programmingLanguages: 'not-an-array' // Invalid programmingLanguages
        };
        expect(() => validateExtensionManifest(manifest)).toThrow(ExtensionError);
    });

    test('Validate an extension manifest with duplicate block types', () => {
        const manifest = {
            ...baseManifest,
            blocks: [
                {
                    type: 'test-block',
                    supportedLanguages: ['arduino']
                },
                {
                    type: 'test-block', // Duplicate block type
                    supportedLanguages: ['arduino']
                }
            ]
        };
        expect(() => validateExtensionManifest(manifest)).toThrow(ExtensionError);
    });

    test('Validate generator coverage for blocks and languages', () => {
        const blocks = ['test-block'];
        const codeGenerator: CodeGenerator = {
            forBlock: {
                'test-block': () => 'generated code'
            },
        } as unknown as CodeGenerator;
        expect(() => validateGeneratorKey(codeGenerator, blocks)).not.toThrow();
    });

    test('Validate generator coverage with missing generator key', () => {
        const blocks = ['test-block'];
        const codeGenerator: CodeGenerator = {
            forBlock: {
                // Missing generator for 'test-block'
            },
        } as unknown as CodeGenerator;
        expect(() => validateGeneratorKey(codeGenerator, blocks)).toThrow(ExtensionError);
    });
});
