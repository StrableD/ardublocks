import rendererConfig from './webpack/renderer.config.mjs';
import electronConfig from './webpack/electron.config.mjs';
import backendConfig from './webpack/backend.config.mjs';

export default (env, argv) => {
    const target = env?.target || process.env.TARGET || 'web';

    if (target === 'electron') {
        console.log('Building for Electron...');
        return electronConfig;
    }

    if (target === 'backend') {
        console.log('Building backend server...');
        return backendConfig;
    }

    if ((argv?.mode || 'development') === 'development') {
        console.log('Building for web...');
    }

    return rendererConfig;
};
