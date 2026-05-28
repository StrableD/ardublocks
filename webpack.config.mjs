/* eslint-disable no-console */
import path from 'path';
import { fileURLToPath } from 'url';
const rootDir = path.dirname(fileURLToPath(import.meta.url));
console.log('Setting global.rootDir to:', rootDir);
global.rootDir = rootDir;

export default async (env, argv) => {
    const target = env?.target || process.env.TARGET || 'web';

    if (target === 'electron-shell') {
        console.log('Building for Electron...');
        return await import('./webpack/electron.config.mjs').then(module => module.default);
    }

    // Builds only the backend server and assets, without the renderer process
    if (target === 'backend') {
        console.log('Building backend server...');
        const backendConfig = await import('./webpack/backend.config.mjs').then(module => module.default);
        const assetsConfig = await import('./webpack/assets.config.mjs').then(module => module.default);
        return [backendConfig, assetsConfig];
    }

    // Builds only the assets (currently maybe useless as it only copies files, could be useful if we add more processing steps for assets in the future)
    if (target === 'assets') {
        console.log('Building extension bundles...');
        return await import('./webpack/assets.config.mjs').then(module => module.default);
    }

    if ((argv?.mode || 'development') === 'development') {
        console.log('Building for web...');
    }

    // Default to building the web renderer process (this maybe needs to be changed as the web frontend is currently build by Vite, could be removed in the future)
    return await import('./webpack/renderer.config.mjs').then(module => module.default);
};
