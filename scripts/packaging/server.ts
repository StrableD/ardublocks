import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { ReleaseTarget } from './package.js';

export async function buildServerPackage(
  target: ReleaseTarget,
  outputPath: string,
  version: string
): Promise<string> {
  const outputDir = path.dirname(outputPath);
  mkdirSync(outputDir, { recursive: true });

  const manifest = {
    product: target.product,
    platform: target.platform,
    format: target.format,
    arch: target.arch,
    version,
    kind: 'server',
    generatedAt: new Date().toISOString()
  };

  const manifestPath = `${outputPath}.json`;
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

  return manifestPath;
}