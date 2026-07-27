import path from 'node:path';
import tsconfigBase from '../../tsconfig.base.json' with { type: 'json' };
import assetsConfig from '../../webpack/assets.config.mjs';
import mainConfig from './main.config.mjs';
import preloadConfig from './preload.config.mjs';
import tsconfig from './tsconfig.json' with { type: 'json' };

const mergedTsconfig = {
    ...tsconfigBase,
    ...tsconfig
};

const outdir = path.resolve(mergedTsconfig.compilerOptions.rootDir, mergedTsconfig.compilerOptions.outDir);

/**
 * Webpack configuration for the Electron application. It combines the configurations for copying static assets, bundling the main process code, and bundling the preload script. Each configuration is defined in its respective file (assets.config.mjs, main.config.mjs, preload.config.mjs) and is exported as an array to be used by Webpack when building the Electron application.
 */
export default [assetsConfig(outdir), mainConfig, preloadConfig];
