import { cpSync, mkdirSync, readdirSync, rmSync, statSync } from 'fs';
import { join, relative } from 'path';

const repoRoot = process.cwd();
const guiStaticDir = join(repoRoot, 'src', 'frontend', 'gui', 'static');
const mediaTargetDir = join(guiStaticDir, 'media');
const devicesTargetDir = join(guiStaticDir, 'devices');

function ensureCleanDir(dir: string) {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
}

function copyDirIfExists(sourceDir: string, targetDir: string) {
    try {
        const sourceStats = statSync(sourceDir);
        if (!sourceStats.isDirectory()) {
            return;
        }
    } catch {
        return;
    }

    cpSync(sourceDir, targetDir, { recursive: true });
}

function copyDeviceDefinitions(sourceDir: string, targetDir: string) {
    const entries = readdirSync(sourceDir, { withFileTypes: true });

    for (const entry of entries) {
        const sourcePath = join(sourceDir, entry.name);
        const relativePath = relative(sourceDir, sourcePath);
        const targetPath = join(targetDir, relativePath);

        if (entry.isDirectory()) {
            mkdirSync(targetPath, { recursive: true });
            copyDeviceDefinitions(sourcePath, targetPath);
            continue;
        }

        if (entry.isFile() && entry.name !== 'schema.json') {
            cpSync(sourcePath, targetPath);
        }
    }
}

ensureCleanDir(mediaTargetDir);
ensureCleanDir(devicesTargetDir);

copyDirIfExists(join(repoRoot, 'src', 'media'), mediaTargetDir);
copyDirIfExists(join(repoRoot, 'node_modules', 'blockly', 'media'), mediaTargetDir);
copyDeviceDefinitions(join(repoRoot, 'src', 'backend', 'devices'), devicesTargetDir);

console.log('Synced frontend assets to src/frontend/gui/static');
