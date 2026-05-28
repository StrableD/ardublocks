import assetsConfig from './assets.config.mjs';
import mainConfig from './main.config.mjs';
import preloadConfig from './preload.config.mjs';

/**
 * Webpack configuration for the Electron application. It combines the configurations for copying static assets, bundling the main process code, and bundling the preload script. Each configuration is defined in its respective file (assets.config.mjs, main.config.mjs, preload.config.mjs) and is exported as an array to be used by Webpack when building the Electron application.
 */
export default [assetsConfig, mainConfig, preloadConfig];
