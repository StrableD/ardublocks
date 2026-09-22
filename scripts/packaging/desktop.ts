import { existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ReleaseTarget } from './package.js';

const formatToElectronBuilderTarget: Record<string, string> = {
    appimage: 'AppImage',
    deb: 'deb',
    rpm: 'rpm',
    exe: 'nsis',
    msi: 'msi',
    dmg: 'dmg',
    pkg: 'pkg'
};

export async function buildDesktopPackage(target: ReleaseTarget, outputPath: string, version: string): Promise<string> {
    if (target.product !== 'desktop') {
        throw new Error(`Unsupported product for desktop builder: ${target.product}`);
    }

    const electronBuilderTarget = formatToElectronBuilderTarget[target.format];
    if (!electronBuilderTarget) {
        throw new Error(`Unsupported desktop format: ${target.format}`);
    }

    const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
    const builderBinary = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    const mainBundlePath = path.join(rootDir, 'dist', 'main.js');

    if (!existsSync(mainBundlePath)) {
        const npmBinary = process.platform === 'win32' ? 'npm.cmd' : 'npm';
        execFileSync(npmBinary, ['run', 'build:desktop'], {
            cwd: rootDir,
            stdio: 'inherit'
        });
    }

    let platformFlag = '';
    if (target.platform === 'linux') {
        platformFlag = '--linux';
    } else if (target.platform === 'windows') {
        platformFlag = '--win';
    } else if (target.platform === 'macos') {
        platformFlag = '--mac';
    } else {
        throw new Error(`Unsupported desktop platform: ${target.platform}`);
    }

    const tmpDir = path.join(rootDir, 'packages', 'tmp');
    if (!existsSync(tmpDir)) {
        mkdirSync(tmpDir, { recursive: true });
    }

    execFileSync(builderBinary, ['electron-builder', '--config', 'electron-builder.yml', platformFlag, electronBuilderTarget, '--publish', 'never'], {
        cwd: rootDir,
        stdio: 'inherit',
        env: {
            ...process.env,
            APP_VERSION: version,
            TMPDIR: tmpDir,
            TMP: tmpDir,
            TEMP: tmpDir
        }
    });

    return outputPath;
}
