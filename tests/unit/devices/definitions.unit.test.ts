import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'fs';
import { join, resolve } from 'path';

interface PinDefinition {
    pinId: string | number;
    type: string[];
    label: string;
}

interface VendorDefinition {
    vendorId: string;
    productId: string;
}

interface BoardDefinition {
    fqbn: string;
    name: string;
    manufacturer: string;
    description: string;
    pins: PinDefinition[];
    vendors?: VendorDefinition[];
    capabilities?: string[];
}

function findDefinitionFiles(dir: string): string[] {
    const results: string[] = [];
    const entries = readdirSync(dir);
    for (const entry of entries) {
        const fullPath = join(dir, entry);
        const stat = statSync(fullPath);
        if (stat.isDirectory()) {
            results.push(...findDefinitionFiles(fullPath));
        } else if (entry === 'definition.json') {
            results.push(fullPath);
        }
    }
    return results;
}

describe('Device Definitions Domain Validation', () => {
    const devicesDir = resolve(import.meta.dirname, '../../../devices');
    const definitionFiles = findDefinitionFiles(devicesDir);

    it('finds all device definition files in devices directory', () => {
        expect(definitionFiles.length).toBeGreaterThan(0);
        // Currently there are 7 built-in device definitions
        expect(definitionFiles.length).toBeGreaterThanOrEqual(7);
    });

    const parsedDefinitions: { file: string; def: BoardDefinition }[] = [];

    it('parses every definition.json as valid JSON conforming to BoardDefinition schema', () => {
        for (const file of definitionFiles) {
            const content = readFileSync(file, 'utf-8');
            let def: BoardDefinition;
            expect(() => {
                def = JSON.parse(content);
            }, `File ${file} must be valid JSON`).not.toThrow();

            // @ts-ignore
            parsedDefinitions.push({ file, def: def! });

            expect(def!.fqbn, `${file}: fqbn must be non-empty string`).toBeTypeOf('string');
            expect(def!.fqbn.length).toBeGreaterThan(0);

            expect(def!.name, `${file}: name must be non-empty string`).toBeTypeOf('string');
            expect(def!.name.length).toBeGreaterThan(0);

            expect(def!.manufacturer, `${file}: manufacturer must be string`).toBeTypeOf('string');
            expect(def!.description, `${file}: description must be string`).toBeTypeOf('string');

            expect(Array.isArray(def!.pins), `${file}: pins must be array`).toBe(true);
            expect(def!.pins.length).toBeGreaterThan(0);

            for (const pin of def!.pins) {
                expect(
                    typeof pin.pinId === 'string' || typeof pin.pinId === 'number',
                    `${file}: pinId must be string or number`
                ).toBe(true);
                expect(Array.isArray(pin.type), `${file}: pin.type must be array`).toBe(true);
                expect(pin.type.length).toBeGreaterThan(0);
                expect(pin.label, `${file}: pin.label must be non-empty string`).toBeTypeOf('string');
            }

            if (def!.vendors) {
                expect(Array.isArray(def!.vendors), `${file}: vendors must be array`).toBe(true);
                for (const vendor of def!.vendors) {
                    expect(vendor.vendorId, `${file}: vendorId must be string`).toBeTypeOf('string');
                    expect(vendor.productId, `${file}: productId must be string`).toBeTypeOf('string');
                }
            }

            if (def!.capabilities) {
                expect(Array.isArray(def!.capabilities), `${file}: capabilities must be array`).toBe(true);
                expect(def!.capabilities.length).toBeGreaterThan(0);
            }
        }
    });

    it('ensures each FQBN is unique and follows the vendor:arch:board format', () => {
        const fqbnSet = new Set<string>();
        const fqbnRegex = /^[a-zA-Z0-9_-]+:[a-zA-Z0-9_-]+:[a-zA-Z0-9_-]+$/;

        for (const { file, def } of parsedDefinitions) {
            expect(def.fqbn, `${file}: FQBN '${def.fqbn}' must match vendor:arch:board regex`).toMatch(fqbnRegex);
            expect(fqbnSet.has(def.fqbn), `${file}: Duplicate FQBN '${def.fqbn}' detected`).toBe(false);
            fqbnSet.add(def.fqbn);
        }
    });

    it('validates standard Arduino and ESP boards exist in definitions', () => {
        const fqbns = parsedDefinitions.map(p => p.def.fqbn);
        expect(fqbns).toContain('arduino:avr:uno');
        expect(fqbns).toContain('arduino:avr:nano');
        expect(fqbns).toContain('arduino:avr:mega');
        expect(fqbns).toContain('arduino:avr:leonardo');
        expect(fqbns).toContain('esp32:esp32:esp32');
        expect(fqbns).toContain('esp8266:esp8266:nodemcuv2');
    });
});
