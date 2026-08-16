import { access, constants, opendir } from 'fs/promises';
import { homedir } from 'os';
import { join, resolve } from 'path';

/**
 * Checks whether a given filesystem path exists.
 *
 * @param path - The absolute or relative filesystem path to check.
 * @returns A promise that resolves to `true` if the path exists, or `false` otherwise.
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
 * Recursively traverses a directory structure starting from `root` and yields paths
 * of directories that contain a specific file (`searchedFilename`).
 *
 * @param root - Root directory path to begin scanning from.
 * @param searchedFilename - Target filename to search for in subdirectories (e.g. `manifest.json` or `definition.json`).
 * @returns An async generator yielding matching absolute directory paths.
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
 * Retrieves the root directory paths for built-in resources of a specified feature.
 *
 * @param feature - Name of the feature (e.g. `'devices'`, `'extensions'`).
 * @returns Array of absolute paths pointing to the built-in resource folders.
 */
export function getBuiltinRoots(feature: string): string[] {
    const roots = [resolve(process.cwd(), 'dist', feature, 'builtin')];
    return roots;
}

/**
 * Retrieves the root directory paths for first-party resources of a specified feature.
 *
 * @param feature - Name of the feature (e.g. `'devices'`, `'extensions'`).
 * @returns Array of absolute paths pointing to first-party resource folders.
 */
export function getFirstPartyRoots(feature: string): string[] {
    const roots = [resolve(process.cwd(), 'dist', feature, 'first-party')];
    return roots;
}

/**
 * Resolves the root directories for third-party assets/definitions of a given feature.
 * Includes user home directory location (`~/.ardublocks/<feature>`) and any paths defined in environment variables.
 *
 * @param feature - The name of the feature (e.g., 'devices', 'extensions').
 * @returns An array of resolved absolute paths for third-party feature assets.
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
