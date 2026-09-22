import { access, constants, opendir } from 'fs/promises';
import { homedir } from 'os';
import { join, resolve } from 'path';

/**
 * Checks if a file or directory exists at the given path.
 * @param path - The path to check.
 * @returns A promise resolving to true if the path exists, false otherwise.
 */
export async function exists(path: string) {
    try {
        await access(path, constants.F_OK);
        return true;
    } catch {
        return false;
    }
}

/**
 * Recursively walks a folder yielding subdirectories that contain a specific file.
 * Once a directory containing the searched file is found, it is yielded and its children are not searched further.
 * @param root - The root directory to start searching from.
 * @param searchedFilename - The filename to look for.
 * @returns An async generator yielding paths to directories containing the searched file.
 */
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

/**
 * Gets the root paths for built-in components of a specific feature.
 * @param feature - The name of the feature (e.g., 'devices', 'extensions').
 * @returns An array of absolute paths pointing to the built-in roots.
 */
export function getBuiltinRoots(feature: string) {
    const roots = [resolve(process.cwd(), 'dist', feature, 'builtin')];
    return roots;
}

/**
 * Gets the root paths for first-party components of a specific feature.
 * @param feature - The name of the feature (e.g., 'devices', 'extensions').
 * @returns An array of absolute paths pointing to the first-party roots.
 */
export function getFirstPartyRoots(feature: string) {
    const roots = [resolve(process.cwd(), 'dist', feature, 'first-party')];
    return roots;
}

/**
 * Gets the root paths for third-party components of a specific feature.
 * This includes the default user directory and any directories specified via environment variables.
 * @param feature - The name of the feature (e.g., 'devices', 'extensions').
 * @returns An array of absolute paths pointing to the third-party roots.
 */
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
