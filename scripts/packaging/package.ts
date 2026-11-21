import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import config from './config.js';
import { buildDesktopPackage } from './desktop.js';
import { buildServerPackage } from './server.js';

export type ProductType = 'desktop' | 'server';
export type PlatformType = 'linux' | 'windows' | 'macos';
export type PackageFormat = 'appimage' | 'deb' | 'rpm' | 'exe' | 'msi' | 'dmg' | 'pkg' | 'sh';
export type ArchitectureType = 'x64' | 'arm64';

export interface ReleaseTarget {
    product: ProductType;
    platform: PlatformType;
    format: PackageFormat;
    arch: ArchitectureType;
}

export interface CliOptions {
    build?: boolean;
    dryRun?: boolean;
    product?: ProductType;
    platform?: PlatformType;
}

export interface ReleasePlanBuildOptions extends CliOptions {
    version?: string;
    outputRoot?: string;
}

export interface ReleasePlan {
    entries: ReleasePlanEntry[];
    version: string;
    outputRoot: string;
}

export interface ReleasePlanOptions {
    version?: string;
    outputRoot?: string;
    product?: ProductType;
    platform?: PlatformType;
}

export interface ReleasePlanEntry {
    target: ReleaseTarget;
    artifactName: string;
    outputPath: string;
    version: string;
}

export function resolveTargets(): ReleaseTarget[] {
    return (config.targets as ReleaseTarget[]) ?? [];
}

function getProjectRoot(): string {
    const currentFile = fileURLToPath(import.meta.url);
    return path.resolve(path.dirname(currentFile), '../..');
}

function readPackageVersion(projectRoot: string): string {
    const packageJsonPath = path.join(projectRoot, 'package.json');
    const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8')) as { version?: string };
    return packageJson.version ?? '0.0.0';
}

function parseCliArgs(argv: string[]): CliOptions {
    const args = {
        build: false,
        dryRun: false,
        product: undefined as ProductType | undefined,
        platform: undefined as PlatformType | undefined
    };

    for (const rawItem of argv) {
        const item = rawItem.toLowerCase();
        if (item === '--build') {
            args.build = true;
        } else if (item === '--dry-run') {
            args.dryRun = true;
        } else if (item === '--desktop') {
            args.product = 'desktop';
        } else if (item === '--server') {
            args.product = 'server';
        } else if (item.startsWith('--product=')) {
            const value = item.split('=')[1];
            if (value === 'desktop' || value === 'server') {
                args.product = value;
            }
        } else if (item === '--linux') {
            args.platform = 'linux';
        } else if (item === '--windows') {
            args.platform = 'windows';
        } else if (item === '--macos') {
            args.platform = 'macos';
        } else if (item.startsWith('--platform=')) {
            const value = item.split('=')[1];
            if (value === 'linux' || value === 'windows' || value === 'macos') {
                args.platform = value;
            }
        }
    }

    if (!args.build && !args.dryRun) {
        args.dryRun = true;
    }

    return args;
}

export async function createReleasePlan(options?: ReleasePlanOptions): Promise<ReleasePlanEntry[]> {
    const projectRoot = getProjectRoot();
    const version = options?.version ?? readPackageVersion(projectRoot);
    const outputRoot = options?.outputRoot ?? path.join(projectRoot, 'packages', 'releases');

    return resolveTargets()
        .filter(target => (options?.product ? target.product === options.product : true))
        .filter(target => (options?.platform ? target.platform === options.platform : true))
        .map(target => {
            const artifactName = `${target.product}-${target.platform}-${target.format}-${target.arch}-${version}`;
            const outputPath = path.join(outputRoot, artifactName);

            return {
                target,
                artifactName,
                outputPath,
                version
            };
        });
}

export async function buildReleasePlan(options?: ReleasePlanBuildOptions): Promise<ReleasePlanEntry[]> {
    const plan = await createReleasePlan({
        version: options?.version,
        outputRoot: options?.outputRoot,
        product: options?.product,
        platform: options?.platform
    });

    const dryRun = options?.dryRun ?? true;

    for (const entry of plan) {
        if (dryRun) {
            // biome-ignore lint/suspicious/noConsole: CLI packaging dry-run output
            console.log(`[dry-run] ${entry.artifactName} -> ${entry.outputPath}`);
            continue;
        }

        if (entry.target.product === 'desktop') {
            await buildDesktopPackage(entry.target, entry.outputPath, entry.version);
        } else {
            await buildServerPackage(entry.target, entry.outputPath, entry.version);
        }
    }

    return plan;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const cli = parseCliArgs(process.argv.slice(2));
    void buildReleasePlan({
        dryRun: cli.dryRun,
        product: cli.product,
        platform: cli.platform
    });
}
