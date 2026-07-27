import constants from 'node:constants';
import { access, opendir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

export abstract class DiscoveryService<T> {
    abstract discoverAll(): void | Promise<void>;
    abstract listAll(): T[] | Promise<T[]>;

    protected async exists(path: string) {
        try {
            await access(path, constants.F_OK);
            return true;
        } catch {
            return false;
        }
    }

    protected async *walkFolder(root: string, searchedFilename: string): AsyncGenerator<string> {
        const resolvedRoot = resolve(root);
        const dir = await opendir(resolvedRoot);

        for await (const entry of dir) {
            const fullPath = join(resolvedRoot, entry.name);
            if (entry.isDirectory()) {
                const targetPath = join(fullPath, searchedFilename);
                if (await this.exists(targetPath)) {
                    yield fullPath;
                    continue;
                }
                yield* this.walkFolder(fullPath, searchedFilename);
            }
        }
    }

    protected getBuiltinRoots(feature: string) {
        const roots = [resolve(process.cwd(), 'dist', feature, 'builtin')];
        return roots;
    }

    protected getFirstPartyRoots(feature: string) {
        const roots = [resolve(process.cwd(), 'dist', feature, 'first-party')];
        return roots;
    }

    protected getThirdPartyRoots(feature: string) {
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
}
