import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ReleaseTarget } from './package.js';

export async function buildDesktopPackage(
  target: ReleaseTarget,
  outputPath: string,
  version: string
): Promise<string> {
  if (target.product !== 'desktop' || target.platform !== 'linux') {
    throw new Error(`Unsupported desktop target: ${target.product}/${target.platform}/${target.format}`);
  }

  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const builderBinary = process.platform === 'win32' ? 'npx.cmd' : 'npx';

  const args = [
    'electron-builder',
    '--config',
    'electron-builder.yml',
    '--linux',
    target.format,
    '--publish',
    'never'
  ];

  execFileSync(builderBinary, args, {
    cwd: rootDir,
    stdio: 'inherit'
  });

  return outputPath;
}