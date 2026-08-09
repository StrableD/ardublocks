import path from 'node:path';
import CopyWebpackPlugin from 'copy-webpack-plugin';

const rootDir = path.resolve(import.meta.dirname, '..');

/**
 * Webpack configuration for copying static assets to the output directory.
 * This includes extensions, devices (excluding schema.json), proto files, and binary files.
 * The output path is determined by the "outDir" oarameter, similar the root folder.
 */
export default outDir => ({
    entry: {},
    output: {
        path: outDir,
        clean: false
    },
    plugins: [
        new CopyWebpackPlugin({
            patterns: [
                {
                    from: path.resolve(rootDir, 'extensions'),
                    to: 'extensions'
                },
                {
                    from: path.resolve(rootDir, 'devices'),
                    to: 'devices',
                    globOptions: { ignore: [path.resolve('**', 'schema.json')] }
                },
                { from: path.resolve(rootDir, 'proto'), to: 'proto' },
                { from: path.resolve(rootDir, 'bin'), to: 'bin' }
            ]
        })
    ]
});
