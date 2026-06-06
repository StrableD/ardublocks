import { cpSync, mkdirSync, rmSync, statSync } from 'fs';
import { join } from 'path';

const repoRoot = process.cwd();
const guiStaticDir = join(repoRoot, 'src', 'platform', 'frontend', 'gui', 'static');
const mediaTargetDir = join(guiStaticDir, 'media');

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

ensureCleanDir(mediaTargetDir);

copyDirIfExists(join(repoRoot, 'src', 'media'), mediaTargetDir);
copyDirIfExists(join(repoRoot, 'node_modules', 'blockly', 'media'), mediaTargetDir);

console.log('Synced frontend assets to src/frontend/gui/static');
