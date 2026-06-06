import { access, constants, opendir } from 'fs/promises';
import { homedir } from 'os';
import { join, resolve } from 'path';

export async function exists(path: string) {
    try {
        await access(path, constants.F_OK);
        return true;
    } catch {
        return false;
    }
}

export async function* walkFolder(root: string, searchedFilename: string): AsyncGenerator<string> {
    const resolvedRoot = resolve(root);
    const dir = await opendir(resolvedRoot);

    for await (const entry of dir) {
        const fullPath = join(resolvedRoot, entry.name);
        if (entry.isDirectory()) {
            const targetPath = join(fullPath, searchedFilename);
            if (await exists(targetPath)) {
                yield fullPath;
                continue;
            }
            yield* walkFolder(fullPath, searchedFilename);
        }
    }
}

export function getBuiltinRoots(feature: string) {
    const roots = [resolve(process.cwd(), 'dist', feature, 'builtin')];
    return roots;
}

export function getFirstPartyRoots(feature: string) {
    const roots = [resolve(process.cwd(), 'dist', feature, 'first-party')];
    return roots;
}

export function getThirdPartyRoots(feature: string) {
    const roots = [resolve(homedir(), '.ardublocks', feature)];
    const fromEnv = process.env[`ARDUBLOCKS_THIRD_PARTY_${feature.toUpperCase()}_DIR`];
    if (typeof fromEnv === 'string' && fromEnv.trim().length > 0) {
        roots.push(
            ...fromEnv
                .split(':')
                .map(entry => resolve(entry.trim()))
                .filter(Boolean)
        );
    }
    return roots;
}
