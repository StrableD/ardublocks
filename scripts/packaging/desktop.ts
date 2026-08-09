import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ReleaseTarget } from './package.js';

const formatToElectronBuilderTarget: Record<'appimage' | 'deb' | 'rpm', string> = {
    appimage: 'AppImage',
    deb: 'deb',
    rpm: 'rpm'
};

export async function buildDesktopPackage(target: ReleaseTarget, outputPath: string, version: string): Promise<string> {
    if (target.product !== 'desktop' || target.platform !== 'linux') {
        throw new Error(`Unsupported desktop target: ${target.product}/${target.platform}/${target.format}`);
    }

    if (target.format !== 'appimage' && target.format !== 'deb' && target.format !== 'rpm') {
        throw new Error(`Unsupported Linux desktop format: ${target.format}`);
    }

    const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
    const builderBinary = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    const linuxTarget = formatToElectronBuilderTarget[target.format];
    const mainBundlePath = path.join(rootDir, 'dist', 'main.js');

    if (!existsSync(mainBundlePath)) {
        const npmBinary = process.platform === 'win32' ? 'npm.cmd' : 'npm';
        execFileSync(npmBinary, ['run', 'build:desktop'], {
            cwd: rootDir,
            stdio: 'inherit'
        });
    }

    execFileSync(builderBinary, ['electron-builder', '--config', 'electron-builder.yml', '--linux', linuxTarget, '--publish', 'never'], {
        cwd: rootDir,
        stdio: 'inherit',
        env: {
            ...process.env,
            APP_VERSION: version
        }
    });

    return outputPath;
}
